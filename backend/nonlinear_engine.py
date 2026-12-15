import math
import mpmath
import sympy as sp
from parser import normalize_math_expression, build_sympy_locals


def _format_sympy_expr(expr) -> str:
    s = str(sp.simplify(expr))
    return s.replace("**", "^")


def _safe_eval_factory(raw_callable, label: str = "f(x)"):
    def _eval(val: float) -> float:
        try:
            y = float(raw_callable(float(val)))
        except (ValueError, ZeroDivisionError, OverflowError, TypeError) as err:
            raise ValueError(
                f"Функция {label} не определена в точке x = {val:.6g} "
                f"(выход из области определения или деление на ноль)"
            ) from err
        if not math.isfinite(y):
            raise ValueError(
                f"Функция {label} принимает бесконечное или нечисловое значение в точке x = {val:.6g}"
            )
        return y

    return _eval


def _analyze_polynomial(expr, x_sym):
    """Анализ многочлена по правилу знаков Декарта и оценка границ корней (Коши)."""
    try:
        poly = sp.Poly(sp.expand(expr), x_sym)
    except Exception:
        return None

    if poly.total_degree() < 1 or not all(c.is_real for c in poly.all_coeffs()):
        return None

    coeffs = [float(c.evalf()) for c in poly.all_coeffs()]
    if not all(math.isfinite(c) for c in coeffs) or abs(coeffs[0]) < 1e-15:
        return None

    def count_sign_changes(seq):
        nz = [v for v in seq if abs(v) > 1e-15]
        changes = 0
        for idx in range(len(nz) - 1):
            if nz[idx] * nz[idx + 1] < 0:
                changes += 1
        return changes

    pos_changes = count_sign_changes(coeffs)
    pos_possible = list(range(pos_changes, -1, -2))

    # P(-x): меняем знак у нечётных степеней
    deg = poly.total_degree()
    neg_coeffs = [c * ((-1) ** (deg - i)) for i, c in enumerate(coeffs)]
    neg_changes = count_sign_changes(neg_coeffs)
    neg_possible = list(range(neg_changes, -1, -2))

    has_zero_root = abs(coeffs[-1]) < 1e-15
    cauchy_bound = 1.0 + max((abs(c) for c in coeffs[1:]), default=0.0) / abs(coeffs[0])

    return {
        "is_polynomial": True,
        "degree": deg,
        "positive_sign_changes": pos_changes,
        "positive_roots_possible": pos_possible,
        "negative_sign_changes": neg_changes,
        "negative_roots_possible": neg_possible,
        "has_zero_root": has_zero_root,
        "cauchy_bound": round(cauchy_bound, 4),
    }


def parse_nonlinear_equation(func_str: str):
    """
    Парсит уравнение f(x) = 0 (или lhs = rhs -> lhs - rhs = 0),
    строит символьные производные f'(x), f''(x) и числовые вычислители.
    """
    if not func_str or not str(func_str).strip():
        raise ValueError("Введите уравнение f(x) = 0")

    raw = str(func_str).strip()
    if "=" in raw:
        parts = raw.split("=")
        if len(parts) != 2:
            raise ValueError("Уравнение должно содержать не более одного знака '='")
        lhs_raw, rhs_raw = parts[0].strip(), parts[1].strip()
        if not lhs_raw:
            raise ValueError("Введите левую часть уравнения")
        if rhs_raw in ("", "0", "0.0"):
            raw = lhs_raw
        else:
            raw = f"({lhs_raw}) - ({rhs_raw})"

    x = sp.Symbol("x", real=True)
    normalized = normalize_math_expression(
        raw,
        allowed_vars=("x",),
        empty_error="Введите уравнение f(x) = 0",
    )
    local_dict = build_sympy_locals({"x": x})

    try:
        expr = sp.sympify(normalized, locals=local_dict)
    except Exception as e:
        raise ValueError(f"Синтаксическая ошибка в записи функции f(x): {e}")

    extra_symbols = expr.free_symbols - {x}
    if extra_symbols:
        names = ", ".join(sorted(str(s) for s in extra_symbols))
        raise ValueError(
            f"В уравнении разрешена только переменная x (неизвестные символы: {names})"
        )

    df_expr = sp.diff(expr, x)
    ddf_expr = sp.diff(df_expr, x)

    f_eval = _safe_eval_factory(sp.lambdify(x, expr, modules=["math"]), "f(x)")
    df_eval = _safe_eval_factory(sp.lambdify(x, df_expr, modules=["math"]), "f'(x)")
    ddf_eval = _safe_eval_factory(sp.lambdify(x, ddf_expr, modules=["math"]), "f''(x)")

    poly_info = _analyze_polynomial(expr, x)

    return {
        "x_sym": x,
        "expr": expr,
        "df_expr": df_expr,
        "ddf_expr": ddf_expr,
        "f_str": _format_sympy_expr(expr),
        "df_str": _format_sympy_expr(df_expr),
        "ddf_str": _format_sympy_expr(ddf_expr),
        "f": f_eval,
        "df": df_eval,
        "ddf": ddf_eval,
        "poly_info": poly_info,
    }


def _find_reference_root(f_eval, a: float, b: float) -> float | None:
    """
    Высокоточное нахождение эталонного корня на [a, b] (для вычисления фактической погрешности)
    с помощью комбинированного бисекционно-секущего уточнения в mpmath.
    """
    low, high = (a, b) if a <= b else (b, a)
    try:
        fa = f_eval(low)
        fb = f_eval(high)
    except Exception:
        return None

    if abs(fa) <= 1e-15:
        return low
    if abs(fb) <= 1e-15:
        return high

    if fa * fb < 0:
        lo, hi = low, high
        flo = fa
        for _ in range(100):
            mid = 0.5 * (lo + hi)
            if abs(hi - lo) <= 1e-15 * max(1.0, abs(mid)):
                return mid
            try:
                fmid = f_eval(mid)
            except Exception:
                break
            if abs(fmid) <= 1e-15:
                return mid
            if flo * fmid < 0:
                hi = mid
            else:
                lo = mid
                flo = fmid
        return 0.5 * (lo + hi)

    # Попытка mpmath.findroot от середины, если знаки совпадают (например, кратный корень)
    try:
        with mpmath.workdps(30):
            r = mpmath.findroot(lambda t: f_eval(float(t)), 0.5 * (low + high))
            if abs(mpmath.im(r)) < 1e-12:
                rv = float(mpmath.re(r))
                if low - 1e-9 <= rv <= high + 1e-9 and abs(f_eval(rv)) < 1e-8:
                    return rv
    except Exception:
        pass
    return None


def _sample_curve(f_eval, x_min: float, x_max: float, num_points: int = 240):
    pts = []
    span = x_max - x_min
    if span <= 0:
        return pts
    for i in range(num_points + 1):
        xv = x_min + (i / num_points) * span
        try:
            yv = f_eval(xv)
            if math.isfinite(yv) and abs(yv) < 1e6:
                pts.append({"x": xv, "y": yv})
            else:
                pts.append({"x": xv, "y": None})
        except Exception:
            pts.append({"x": xv, "y": None})
    return pts


def _check_monotonicity(df_eval, a: float, b: float, samples: int = 16):
    low, high = (a, b) if a <= b else (b, a)
    signs = set()
    min_abs_df = float("inf")
    for i in range(samples + 1):
        xv = low + (i / samples) * (high - low)
        try:
            dv = df_eval(xv)
        except Exception:
            return False, None
        min_abs_df = min(min_abs_df, abs(dv))
        if abs(dv) > 1e-12:
            signs.add(1 if dv > 0 else -1)
    if len(signs) == 1:
        direction = "increasing" if 1 in signs else "decreasing"
        return True, direction
    return False, "non_monotonic"


def isolate_roots(func_str: str, scan_a: float, scan_b: float, step: float = 0.2):
    """
    Модуль 3.1 (Часть 2 ЛР №4): Отделение корней уравнения f(x) = 0
    на отрезке [scan_a; scan_b] с шагом step.
    """
    if not (math.isfinite(scan_a) and math.isfinite(scan_b) and math.isfinite(step)):
        raise ValueError("Границы поиска и шаг должны быть конечными числами")
    if scan_a >= scan_b:
        raise ValueError("Левая граница поиска A должна быть строго меньше правой границы B")
    if step <= 0:
        raise ValueError("Шаг сканирования h должен быть строго положительным")

    n_steps = int(math.ceil((scan_b - scan_a) / step))
    if n_steps > 20000:
        raise ValueError(
            f"Слишком мелкий шаг ({n_steps} точек > 20 000). Увеличьте шаг h или сузьте отрезок [A; B]."
        )

    parsed = parse_nonlinear_equation(func_str)
    f = parsed["f"]
    df = parsed["df"]
    ddf = parsed["ddf"]

    xs = [min(scan_a + i * step, scan_b) for i in range(n_steps + 1)]
    if xs[-1] < scan_b - 1e-12:
        xs.append(scan_b)

    vals = []
    for xv in xs:
        try:
            vals.append(f(xv))
        except Exception:
            vals.append(None)

    intervals = []
    seen_roots = []

    def _register_interval(lo: float, hi: float, exact_hit: bool = False):
        flo = f(lo)
        fhi = f(hi)
        ref = _find_reference_root(f, lo, hi)
        if ref is not None:
            for prev_r in seen_roots:
                if abs(prev_r - ref) < max(1e-7, step * 1e-3):
                    return
            seen_roots.append(ref)

        is_mono, mono_dir = _check_monotonicity(df, lo, hi)
        try:
            dflo = df(lo)
            dfhi = df(hi)
            ddflo = ddf(lo)
            ddfhi = ddf(hi)
            fourier_a = flo * ddflo > 0
            fourier_b = fhi * ddfhi > 0
        except Exception:
            dflo = dfhi = ddflo = ddfhi = None
            fourier_a = fourier_b = False

        recommended_x0 = "a" if fourier_a else ("b" if fourier_b else "a")

        intervals.append(
            {
                "index": len(intervals) + 1,
                "a": round(lo, 10),
                "b": round(hi, 10),
                "fa": flo,
                "fb": fhi,
                "sign_product": flo * fhi,
                "is_monotonic": is_mono,
                "monotonicity": mono_dir,
                "exact_grid_hit": exact_hit,
                "dfa": dflo,
                "dfb": dfhi,
                "ddfa": ddflo,
                "ddfb": ddfhi,
                "fourier_a": fourier_a,
                "fourier_b": fourier_b,
                "recommended_x0": recommended_x0,
                "approx_root": ref if ref is not None else 0.5 * (lo + hi),
            }
        )

    for i in range(len(xs) - 1):
        y1 = vals[i]
        y2 = vals[i + 1]
        if y1 is None or y2 is None:
            continue
        if abs(y1) <= 1e-12:
            # Точное попадание на узел сетки
            lo = max(scan_a, xs[i] - 0.5 * step)
            hi = min(scan_b, xs[i] + 0.5 * step)
            try:
                _register_interval(lo, hi, exact_hit=True)
            except Exception:
                pass
        elif y1 * y2 < 0:
            _register_interval(xs[i], xs[i + 1], exact_hit=False)

    # Проверка самой правой границы
    if vals[-1] is not None and abs(vals[-1]) <= 1e-12:
        lo = max(scan_a, xs[-1] - 0.5 * step)
        hi = xs[-1]
        try:
            _register_interval(lo, hi, exact_hit=True)
        except Exception:
            pass

    # Таблица сканирования (с прореживанием, если точек очень много)
    table_stride = max(1, len(xs) // 120)
    scan_table = []
    for idx in range(0, len(xs), table_stride):
        scan_table.append({"x": round(xs[idx], 8), "fx": vals[idx]})
    if (len(xs) - 1) % table_stride != 0:
        scan_table.append({"x": round(xs[-1], 8), "fx": vals[-1]})

    return {
        "func": func_str,
        "f_str": parsed["f_str"],
        "df_str": parsed["df_str"],
        "ddf_str": parsed["ddf_str"],
        "scan_a": scan_a,
        "scan_b": scan_b,
        "step": step,
        "points_checked": len(xs),
        "intervals": intervals,
        "poly_info": parsed["poly_info"],
        "scan_table": scan_table,
        "curve": _sample_curve(f, scan_a, scan_b, 260),
    }


def _validate_interval_and_eps(a: float, b: float, eps: float):
    if not (math.isfinite(a) and math.isfinite(b) and math.isfinite(eps)):
        raise ValueError("Границы отрезка [a; b] и точность ε должны быть конечными числами")
    if a == b:
        raise ValueError("Левая и правая границы отрезка [a; b] не должны совпадать")
    if eps <= 0 or eps > 10.0:
        raise ValueError("Точность ε должна находиться в диапазоне (0; 10]")
    return (a, b) if a < b else (b, a)


def _run_newton_from_x0(
    f,
    df,
    ddf,
    a: float,
    b: float,
    x0: float,
    eps: float,
    exact_root: float | None,
    max_iter: int = 200,
):
    fx0 = f(x0)
    dfx0 = df(x0)
    ddfx0 = ddf(x0)
    fourier_val = fx0 * ddfx0
    fourier_ok = fourier_val > 0

    iterations = []
    x_curr = float(x0)
    converged = False
    stop_reason = ""
    left_interval_steps = 0

    for i in range(1, max_iter + 1):
        try:
            fx = f(x_curr)
            dfx = df(x_curr)
        except ValueError as err:
            stop_reason = str(err)
            break

        if abs(fx) <= 1e-15:
            iterations.append(
                {
                    "iter": i,
                    "x_prev": x_curr,
                    "fx": fx,
                    "dfx": dfx,
                    "x_next": x_curr,
                    "f_next": fx,
                    "step_diff": 0.0,
                    "abs_error": abs(x_curr - exact_root) if exact_root is not None else None,
                    "in_interval": a - 1e-12 <= x_curr <= b + 1e-12,
                }
            )
            converged = True
            stop_reason = "Точное попадание в корень (|f(x)| ≤ 10⁻¹⁵)"
            break

        if abs(dfx) < 1e-14:
            stop_reason = f"Производная f'(x) обратилась в ноль в точке x = {x_curr:.6g} на итерации {i}"
            break

        x_next = x_curr - fx / dfx
        if not math.isfinite(x_next) or abs(x_next) > 1e12:
            stop_reason = f"Метод расходится на итерации {i} (x = {x_next})"
            break

        step_diff = abs(x_next - x_curr)
        try:
            f_next = f(x_next)
        except ValueError as err:
            stop_reason = f"Выход из области определения в x = {x_next:.6g}: {err}"
            break

        in_interval = (a - 1e-12) <= x_next <= (b + 1e-12)
        if not in_interval:
            left_interval_steps += 1

        iterations.append(
            {
                "iter": i,
                "x_prev": x_curr,
                "fx": fx,
                "dfx": dfx,
                "x_next": x_next,
                "f_next": f_next,
                "step_diff": step_diff,
                "abs_error": abs(x_next - exact_root) if exact_root is not None else None,
                "in_interval": in_interval,
            }
        )

        x_curr = x_next
        if step_diff <= eps:
            converged = True
            stop_reason = f"Достигнута заданная точность |xᵢ₊₁ − xᵢ| ≤ {eps:g}"
            break
    else:
        stop_reason = f"Превышен лимит итераций ({max_iter})"

    final_x = iterations[-1]["x_next"] if iterations else x0
    final_fx = iterations[-1]["f_next"] if iterations else fx0
    final_diff = iterations[-1]["step_diff"] if iterations else None
    abs_error = abs(final_x - exact_root) if exact_root is not None else None
    root_in_interval = (a - 1e-7) <= final_x <= (b + 1e-7)

    return {
        "x0": x0,
        "fx0": fx0,
        "dfx0": dfx0,
        "ddfx0": ddfx0,
        "fourier_product": fourier_val,
        "fourier_satisfied": fourier_ok,
        "root": final_x,
        "f_root": final_fx,
        "residual": abs(final_fx),
        "exact_root": exact_root,
        "abs_error": abs_error,
        "iterations_count": len(iterations),
        "last_step_diff": final_diff,
        "converged": converged,
        "root_in_interval": root_in_interval,
        "left_interval_steps": left_interval_steps,
        "stop_reason": stop_reason,
        "iterations": iterations,
    }


def solve_newton(
    func_str: str,
    a: float,
    b: float,
    eps: float = 1e-6,
    start_mode: str = "both",
    custom_x0: float | None = None,
    max_iter: int = 200,
):
    """
    Часть 1 ЛР №4: Метод касательных (метод Ньютона).
    Поддерживает запуск от левого конца a, правого конца b, обоих концов сразу (п. 4.1-4.3),
    либо от произвольного x0.
    """
    low, high = _validate_interval_and_eps(a, b, eps)
    parsed = parse_nonlinear_equation(func_str)
    f, df, ddf = parsed["f"], parsed["df"], parsed["ddf"]

    fa = f(low)
    fb = f(high)
    sign_change = fa * fb <= 0
    is_mono, mono_dir = _check_monotonicity(df, low, high)
    exact_root = _find_reference_root(f, low, high)

    runs = {}
    if start_mode in ("a", "both"):
        runs["from_a"] = _run_newton_from_x0(f, df, ddf, low, high, low, eps, exact_root, max_iter)
    if start_mode in ("b", "both"):
        runs["from_b"] = _run_newton_from_x0(f, df, ddf, low, high, high, eps, exact_root, max_iter)
    if start_mode == "custom":
        if custom_x0 is None or not math.isfinite(custom_x0):
            raise ValueError("Укажите корректное числовое начальное приближение x₀")
        runs["custom"] = _run_newton_from_x0(f, df, ddf, low, high, custom_x0, eps, exact_root, max_iter)
    if not runs:
        raise ValueError("Неизвестный режим начального приближения (допустимы: a, b, both, custom)")

    # Диапазон построения графика: охватывает [a, b] и начальные шаги касательных (с защитой от выбросов)
    pad = (high - low) * 0.22
    plot_min = low - pad
    plot_max = high + pad
    for run in runs.values():
        for step_rec in run["iterations"][:6]:
            for xv in (step_rec["x_prev"], step_rec["x_next"]):
                if low - 2.5 * (high - low) <= xv <= high + 2.5 * (high - low):
                    plot_min = min(plot_min, xv - (high - low) * 0.08)
                    plot_max = max(plot_max, xv + (high - low) * 0.08)

    primary_key = (
        "custom"
        if "custom" in runs
        else ("from_a" if start_mode == "a" else ("from_b" if start_mode == "b" else (
            "from_a"
            if runs["from_a"]["converged"] and (
                not runs["from_b"]["converged"]
                or runs["from_a"]["iterations_count"] <= runs["from_b"]["iterations_count"]
            )
            else "from_b"
        )))
    )

    return {
        "method": "newton",
        "method_name": "Метод касательных (Ньютона)",
        "func": func_str,
        "f_str": parsed["f_str"],
        "df_str": parsed["df_str"],
        "ddf_str": parsed["ddf_str"],
        "a": low,
        "b": high,
        "fa": fa,
        "fb": fb,
        "eps": eps,
        "sign_change": sign_change,
        "is_monotonic": is_mono,
        "monotonicity": mono_dir,
        "exact_root": exact_root,
        "start_mode": start_mode,
        "primary_key": primary_key,
        "runs": runs,
        "poly_info": parsed["poly_info"],
        "plot_range": [plot_min, plot_max],
        "curve": _sample_curve(f, plot_min, plot_max, 260),
    }


def solve_bisection(
    func_str: str,
    a: float,
    b: float,
    eps: float = 1e-6,
    max_iter: int = 300,
):
    """
    Часть 2 ЛР №4 (модуль 3.2): Метод дихотомии (деления отрезка пополам).
    Сужаем [a; b] по знаку f(a)·f(x₀) < 0, пока длина отрезка не станет ≤ eps.
    """
    low, high = _validate_interval_and_eps(a, b, eps)
    parsed = parse_nonlinear_equation(func_str)
    f, df = parsed["f"], parsed["df"]

    fa = f(low)
    fb = f(high)
    if fa * fb > 0:
        raise ValueError(
            f"Условие f(a)·f(b) < 0 не выполнено на отрезке [{low}; {high}]: "
            f"f({low}) = {fa:.6g}, f({high}) = {fb:.6g}. "
            f"Воспользуйтесь модулем «Отделение корней» для выбора интервала изоляции."
        )

    is_mono, mono_dir = _check_monotonicity(df, low, high)
    exact_root = _find_reference_root(f, low, high)
    theoretical_iters = max(1, int(math.ceil(math.log2((high - low) / eps))))

    iterations = []
    curr_a, curr_b = low, high
    curr_fa, curr_fb = fa, fb
    converged = False
    stop_reason = ""

    if abs(curr_fa) <= 1e-15:
        converged = True
        root = curr_a
        f_root = curr_fa
        stop_reason = "Левый конец отрезка является точным корнем (f(a) = 0)"
    elif abs(curr_fb) <= 1e-15:
        converged = True
        root = curr_b
        f_root = curr_fb
        stop_reason = "Правый конец отрезка является точным корнем (f(b) = 0)"
    else:
        for i in range(1, max_iter + 1):
            xm = 0.5 * (curr_a + curr_b)
            fxm = f(xm)

            if abs(fxm) <= 1e-15:
                iterations.append(
                    {
                        "iter": i,
                        "a": curr_a,
                        "b": curr_b,
                        "fa": curr_fa,
                        "fb": curr_fb,
                        "x_mid": xm,
                        "fx": fxm,
                        "prod_left": curr_fa * fxm,
                        "interval_len": 0.0,
                        "chosen_half": "exact",
                        "abs_error": abs(xm - exact_root) if exact_root is not None else None,
                    }
                )
                curr_a = curr_b = xm
                converged = True
                stop_reason = "Точное попадание в корень (f(x₀) = 0)"
                break

            prod_left = curr_fa * fxm
            if prod_left < 0:
                next_a, next_b = curr_a, xm
                next_fa, next_fb = curr_fa, fxm
                chosen_half = "left"
            else:
                next_a, next_b = xm, curr_b
                next_fa, next_fb = fxm, curr_fb
                chosen_half = "right"

            new_len = abs(next_b - next_a)
            iterations.append(
                {
                    "iter": i,
                    "a": curr_a,
                    "b": curr_b,
                    "fa": curr_fa,
                    "fb": curr_fb,
                    "x_mid": xm,
                    "fx": fxm,
                    "prod_left": prod_left,
                    "interval_len": new_len,
                    "chosen_half": chosen_half,
                    "abs_error": abs(xm - exact_root) if exact_root is not None else None,
                }
            )

            curr_a, curr_b = next_a, next_b
            curr_fa, curr_fb = next_fa, next_fb

            if new_len <= eps:
                converged = True
                stop_reason = f"Длина отрезка |b − a| = {new_len:.3e} ≤ {eps:g}"
                break
        else:
            stop_reason = f"Превышен лимит итераций ({max_iter})"

        root = 0.5 * (curr_a + curr_b)
        f_root = f(root)

    pad = (high - low) * 0.18
    plot_min, plot_max = low - pad, high + pad

    return {
        "method": "bisection",
        "method_name": "Метод дихотомии (деления отрезка пополам)",
        "func": func_str,
        "f_str": parsed["f_str"],
        "df_str": parsed["df_str"],
        "ddf_str": parsed["ddf_str"],
        "a": low,
        "b": high,
        "fa": fa,
        "fb": fb,
        "eps": eps,
        "is_monotonic": is_mono,
        "monotonicity": mono_dir,
        "final_interval": [curr_a, curr_b],
        "final_length": abs(curr_b - curr_a),
        "root": root,
        "f_root": f_root,
        "residual": abs(f_root),
        "exact_root": exact_root,
        "abs_error": abs(root - exact_root) if exact_root is not None else None,
        "iterations_count": len(iterations),
        "theoretical_iters": theoretical_iters,
        "converged": converged,
        "stop_reason": stop_reason,
        "iterations": iterations,
        "poly_info": parsed["poly_info"],
        "plot_range": [plot_min, plot_max],
        "curve": _sample_curve(f, plot_min, plot_max, 260),
    }


def solve_chord(
    func_str: str,
    a: float,
    b: float,
    eps: float = 1e-6,
    max_iter: int = 500,
):
    """
    Часть 3 ЛР №4: Метод хорд (Regula Falsi / линейной интерполяции).
    Хорда через (aᵢ, f(aᵢ)) и (bᵢ, f(bᵢ)) пересекает ось Ox в точке
    xᵢ = aᵢ − f(aᵢ)·(bᵢ − aᵢ) / (f(bᵢ) − f(aᵢ)).
    """
    low, high = _validate_interval_and_eps(a, b, eps)
    parsed = parse_nonlinear_equation(func_str)
    f, df, ddf = parsed["f"], parsed["df"], parsed["ddf"]

    fa = f(low)
    fb = f(high)
    if fa * fb > 0:
        raise ValueError(
            f"Условие f(a)·f(b) < 0 не выполнено на отрезке [{low}; {high}]: "
            f"f({low}) = {fa:.6g}, f({high}) = {fb:.6g}. "
            f"Воспользуйтесь модулем «Отделение корней» для выбора интервала изоляции."
        )

    is_mono, mono_dir = _check_monotonicity(df, low, high)
    exact_root = _find_reference_root(f, low, high)

    try:
        ddfa = ddf(low)
        ddfb = ddf(high)
        fourier_a = fa * ddfa > 0
        fourier_b = fb * ddfb > 0
    except Exception:
        fourier_a = fourier_b = False

    iterations = []
    curr_a, curr_b = low, high
    curr_fa, curr_fb = fa, fb
    prev_x = None
    converged = False
    stop_reason = ""
    left_moves = 0
    right_moves = 0

    if abs(curr_fa) <= 1e-15:
        converged = True
        root = curr_a
        f_root = curr_fa
        stop_reason = "Левый конец отрезка является точным корнем (f(a) = 0)"
    elif abs(curr_fb) <= 1e-15:
        converged = True
        root = curr_b
        f_root = curr_fb
        stop_reason = "Правый конец отрезка является точным корнем (f(b) = 0)"
    else:
        for i in range(1, max_iter + 1):
            denom = curr_fb - curr_fa
            if abs(denom) < 1e-15:
                stop_reason = f"Знаменатель f(b) − f(a) обратился в ноль на итерации {i}"
                break

            x_chord = curr_a - curr_fa * (curr_b - curr_a) / denom
            fx = f(x_chord)

            if prev_x is None:
                # На 1-м шаге сравниваем с ближайшим подвижным концом
                step_diff = min(abs(x_chord - curr_a), abs(x_chord - curr_b))
            else:
                step_diff = abs(x_chord - prev_x)

            if abs(fx) <= 1e-15:
                iterations.append(
                    {
                        "iter": i,
                        "a": curr_a,
                        "b": curr_b,
                        "fa": curr_fa,
                        "fb": curr_fb,
                        "x_chord": x_chord,
                        "fx": fx,
                        "step_diff": step_diff,
                        "chosen_half": "exact",
                        "abs_error": abs(x_chord - exact_root) if exact_root is not None else None,
                    }
                )
                prev_x = x_chord
                converged = True
                stop_reason = "Точное попадание в корень (|f(x)| ≤ 10⁻¹⁵)"
                break

            if curr_fa * fx < 0:
                chosen_half = "left"
                next_a, next_b = curr_a, x_chord
                next_fa, next_fb = curr_fa, fx
                right_moves += 1
            else:
                chosen_half = "right"
                next_a, next_b = x_chord, curr_b
                next_fa, next_fb = fx, curr_fb
                left_moves += 1

            iterations.append(
                {
                    "iter": i,
                    "a": curr_a,
                    "b": curr_b,
                    "fa": curr_fa,
                    "fb": curr_fb,
                    "x_chord": x_chord,
                    "fx": fx,
                    "step_diff": step_diff,
                    "chosen_half": chosen_half,
                    "abs_error": abs(x_chord - exact_root) if exact_root is not None else None,
                }
            )

            curr_a, curr_b = next_a, next_b
            curr_fa, curr_fb = next_fa, next_fb

            if prev_x is not None and step_diff <= eps:
                prev_x = x_chord
                converged = True
                stop_reason = f"Достигнута заданная точность |xᵢ − xᵢ₋₁| ≤ {eps:g}"
                break

            prev_x = x_chord
        else:
            stop_reason = f"Превышен лимит итераций ({max_iter})"

        root = prev_x if prev_x is not None else 0.5 * (curr_a + curr_b)
        f_root = f(root)

    if left_moves > 0 and right_moves == 0:
        fixed_endpoint = "b"
    elif right_moves > 0 and left_moves == 0:
        fixed_endpoint = "a"
    elif left_moves == 0 and right_moves == 0:
        fixed_endpoint = "none"
    else:
        fixed_endpoint = "alternating"

    pad = (high - low) * 0.18
    plot_min, plot_max = low - pad, high + pad

    return {
        "method": "chord",
        "method_name": "Метод хорд",
        "func": func_str,
        "f_str": parsed["f_str"],
        "df_str": parsed["df_str"],
        "ddf_str": parsed["ddf_str"],
        "a": low,
        "b": high,
        "fa": fa,
        "fb": fb,
        "eps": eps,
        "is_monotonic": is_mono,
        "monotonicity": mono_dir,
        "fourier_a": fourier_a,
        "fourier_b": fourier_b,
        "fixed_endpoint": fixed_endpoint,
        "root": root,
        "f_root": f_root,
        "residual": abs(f_root),
        "exact_root": exact_root,
        "abs_error": abs(root - exact_root) if exact_root is not None else None,
        "iterations_count": len(iterations),
        "last_step_diff": iterations[-1]["step_diff"] if iterations else 0.0,
        "converged": converged,
        "stop_reason": stop_reason,
        "iterations": iterations,
        "poly_info": parsed["poly_info"],
        "plot_range": [plot_min, plot_max],
        "curve": _sample_curve(f, plot_min, plot_max, 260),
    }


def compare_nonlinear_methods(func_str: str, a: float, b: float, eps: float = 1e-6):
    """
    Сводное сравнение всех 3 методов ЛР №4 (Касательных от a и от b, Дихотомии, Хорд)
    на одном уравнении и отрезке изоляции [a; b].
    """
    newton_res = solve_newton(func_str, a, b, eps, start_mode="both")
    bisection_res = None
    bisection_err = None
    chord_res = None
    chord_err = None

    try:
        bisection_res = solve_bisection(func_str, a, b, eps)
    except Exception as e:
        bisection_err = str(e)

    try:
        chord_res = solve_chord(func_str, a, b, eps)
    except Exception as e:
        chord_err = str(e)

    summary = []
    n_a = newton_res["runs"]["from_a"]
    n_b = newton_res["runs"]["from_b"]

    summary.append(
        {
            "id": "newton_a",
            "method": "newton",
            "name": f"Метод касательных (x₀ = a = {newton_res['a']:g})",
            "short_name": "Ньютон (от a)",
            "root": n_a["root"],
            "f_root": n_a["f_root"],
            "residual": n_a["residual"],
            "abs_error": n_a["abs_error"],
            "iterations": n_a["iterations_count"],
            "converged": n_a["converged"] and n_a["root_in_interval"],
            "note": (
                f"Условие Фурье в точке (выходов за [a;b]: {n_a['left_interval_steps']})"
                if n_a["fourier_satisfied"] and n_a["left_interval_steps"] > 0
                else (
                    "Условие Фурье выполнено"
                    if n_a["fourier_satisfied"]
                    else (
                        f"Фурье не выполнено, выходов за [a;b]: {n_a['left_interval_steps']}"
                        if n_a["left_interval_steps"] > 0
                        else "Фурье не выполнено (сошёлся внутри [a;b])"
                    )
                )
            ),
            "convergence_series": [
                {
                    "iter": r["iter"],
                    "error": r["abs_error"] if r["abs_error"] is not None else r["step_diff"],
                    "step_diff": r["step_diff"],
                }
                for r in n_a["iterations"]
            ],
        }
    )

    summary.append(
        {
            "id": "newton_b",
            "method": "newton",
            "name": f"Метод касательных (x₀ = b = {newton_res['b']:g})",
            "short_name": "Ньютон (от b)",
            "root": n_b["root"],
            "f_root": n_b["f_root"],
            "residual": n_b["residual"],
            "abs_error": n_b["abs_error"],
            "iterations": n_b["iterations_count"],
            "converged": n_b["converged"] and n_b["root_in_interval"],
            "note": (
                f"Условие Фурье в точке (выходов за [a;b]: {n_b['left_interval_steps']})"
                if n_b["fourier_satisfied"] and n_b["left_interval_steps"] > 0
                else (
                    "Условие Фурье выполнено"
                    if n_b["fourier_satisfied"]
                    else (
                        f"Фурье не выполнено, выходов за [a;b]: {n_b['left_interval_steps']}"
                        if n_b["left_interval_steps"] > 0
                        else "Фурье не выполнено (сошёлся внутри [a;b])"
                    )
                )
            ),
            "convergence_series": [
                {
                    "iter": r["iter"],
                    "error": r["abs_error"] if r["abs_error"] is not None else r["step_diff"],
                    "step_diff": r["step_diff"],
                }
                for r in n_b["iterations"]
            ],
        }
    )

    if bisection_res is not None:
        summary.append(
            {
                "id": "bisection",
                "method": "bisection",
                "name": "Метод дихотомии (деления пополам)",
                "short_name": "Дихотомия",
                "root": bisection_res["root"],
                "f_root": bisection_res["f_root"],
                "residual": bisection_res["residual"],
                "abs_error": bisection_res["abs_error"],
                "iterations": bisection_res["iterations_count"],
                "converged": bisection_res["converged"],
                "note": f"Теорет. ⌈log₂((b−a)/ε)⌉ = {bisection_res['theoretical_iters']}",
                "convergence_series": [
                    {
                        "iter": r["iter"],
                        "error": r["abs_error"] if r["abs_error"] is not None else r["interval_len"],
                        "step_diff": r["interval_len"],
                    }
                    for r in bisection_res["iterations"]
                ],
            }
        )
    else:
        summary.append(
            {
                "id": "bisection",
                "method": "bisection",
                "name": "Метод дихотомии (деления пополам)",
                "short_name": "Дихотомия",
                "root": None,
                "f_root": None,
                "residual": None,
                "abs_error": None,
                "iterations": 0,
                "converged": False,
                "note": bisection_err or "Не применим",
                "convergence_series": [],
            }
        )

    if chord_res is not None:
        fixed_map = {
            "a": "Неподвижен конец a",
            "b": "Неподвижен конец b",
            "alternating": "Двустороннее сужение",
            "none": "Точный корень на границе",
        }
        summary.append(
            {
                "id": "chord",
                "method": "chord",
                "name": "Метод хорд",
                "short_name": "Метод хорд",
                "root": chord_res["root"],
                "f_root": chord_res["f_root"],
                "residual": chord_res["residual"],
                "abs_error": chord_res["abs_error"],
                "iterations": chord_res["iterations_count"],
                "converged": chord_res["converged"],
                "note": fixed_map.get(chord_res["fixed_endpoint"], ""),
                "convergence_series": [
                    {
                        "iter": r["iter"],
                        "error": r["abs_error"] if r["abs_error"] is not None else r["step_diff"],
                        "step_diff": r["step_diff"],
                    }
                    for r in chord_res["iterations"]
                ],
            }
        )
    else:
        summary.append(
            {
                "id": "chord",
                "method": "chord",
                "name": "Метод хорд",
                "short_name": "Метод хорд",
                "root": None,
                "f_root": None,
                "residual": None,
                "abs_error": None,
                "iterations": 0,
                "converged": False,
                "note": chord_err or "Не применим",
                "convergence_series": [],
            }
        )

    return {
        "func": func_str,
        "f_str": newton_res["f_str"],
        "df_str": newton_res["df_str"],
        "ddf_str": newton_res["ddf_str"],
        "a": newton_res["a"],
        "b": newton_res["b"],
        "fa": newton_res["fa"],
        "fb": newton_res["fb"],
        "eps": eps,
        "exact_root": newton_res["exact_root"],
        "is_monotonic": newton_res["is_monotonic"],
        "monotonicity": newton_res["monotonicity"],
        "poly_info": newton_res["poly_info"],
        "summary": summary,
        "newton": newton_res,
        "bisection": bisection_res,
        "chord": chord_res,
        "plot_range": newton_res["plot_range"],
        "curve": newton_res["curve"],
    }
