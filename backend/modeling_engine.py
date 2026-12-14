import math
import sympy as sp
import math_engine as me


DEFAULT_R_EARTH_KM = 6377.0  # r_земли = 6377 км = 6.377 * 10^6 м
DEFAULT_R_RATIO = 60.27      # R = 60.27 * r_земли
DEFAULT_G = 9.81             # g = 9.81 м/с^2 (2g = 19.62)


def _compute_errors(val: float, exact: float):
    abs_err = abs(exact - val)
    rel_err = (abs_err / abs(exact)) * 100.0 if abs(exact) > 1e-15 else 0.0
    return abs_err, rel_err


def _doubling_accuracy_table(
    f,
    a: float,
    b: float,
    eps: float,
    method: str = "simpson",
    offset: float = 0.0,
    scale: float = 1.0,
    exact: float | None = None,
    n_start: int = 2,
    max_doublings: int = 16,
):
    """
    Практическая оценка точности численного интегрирования методом удвоения числа разбиений
    (по лекции «Оценка точности численного интегрирования»):
    вычисляются S_N и S_{2N} до выполнения δS = |(S_{2N} - S_N) / S_{2N}| <= eps.
    """
    if method == "simpson":
        quad = me.simpson
        n = n_start if n_start % 2 == 0 else n_start + 1
    elif method == "trapezoid":
        quad = me.trapezoid
        n = max(1, n_start)
    elif method == "mid_rect":
        quad = me.mid_rect
        n = max(1, n_start)
    elif method == "left_rect":
        quad = me.left_rect
        n = max(1, n_start)
    else:
        raise ValueError(f"Неизвестный метод для удвоения сетки: {method}")

    rows = []
    prev_val = None
    converged = False

    for step_idx in range(max_doublings + 1):
        h = (b - a) / n
        raw_num = quad(f, a, b, n)
        val = offset + scale * raw_num
        delta_s = None
        if prev_val is not None:
            denom = abs(val) if abs(val) > 1e-15 else 1.0
            delta_s = abs(val - prev_val) / denom

        abs_err, rel_err = (
            _compute_errors(val, exact) if exact is not None else (None, None)
        )
        rows.append(
            {
                "n": n,
                "h": h,
                "value": val,
                "delta_s": delta_s,
                "abs_error": abs_err,
                "rel_error": rel_err,
                "reached": (delta_s is not None and delta_s <= eps),
            }
        )
        if delta_s is not None and delta_s <= eps:
            converged = True
            break
        prev_val = val
        n *= 2

    return {
        "method": method,
        "eps": eps,
        "converged": converged,
        "final_n": rows[-1]["n"],
        "final_value": rows[-1]["value"],
        "final_delta_s": rows[-1]["delta_s"],
        "rows": rows,
    }


def _run_all_methods(
    f,
    a: float,
    b: float,
    n: int,
    eps_rel: float,
    exact: float,
    offset: float = 0.0,
    scale: float = 1.0,
    allow_right_endpoint: bool = True,
):
    """Запускает базовые методы math_engine.py и возвращает сводную таблицу."""
    n_even = n if n % 2 == 0 else n + 1
    items = []

    const_specs = [
        ("left_rect", "Левые прямоугольники", "Постоянный шаг", n, True),
        ("right_rect", "Правые прямоугольники", "Постоянный шаг", n, allow_right_endpoint),
        ("mid_rect", "Средние прямоугольники", "Постоянный шаг", n, True),
        ("trapezoid", "Метод трапеций", "Постоянный шаг", n, allow_right_endpoint),
        ("simpson", "Метод Симпсона (парабол)", "Постоянный шаг", n_even, allow_right_endpoint),
    ]

    for key, name, algo_label, actual_n, supported in const_specs:
        if not supported:
            items.append(
                {
                    "id": key,
                    "algo": algo_label,
                    "methodName": name,
                    "n": actual_n,
                    "step": f"n={actual_n}",
                    "result": None,
                    "exact": exact,
                    "abs_error": None,
                    "rel_error": None,
                    "error_note": "Точка x = b является особенностью (f(b) = ∞)",
                }
            )
            continue

        quad_fn = getattr(me, key)
        val = offset + scale * quad_fn(f, a, b, actual_n)
        abs_err, rel_err = _compute_errors(val, exact)
        items.append(
            {
                "id": key,
                "algo": algo_label,
                "methodName": name,
                "n": actual_n,
                "step": f"n={actual_n}",
                "result": val,
                "exact": exact,
                "abs_error": abs_err,
                "rel_error": rel_err,
            }
        )

    # Переменный шаг: удвоение сетки по лекции (Симпсон и трапеции), если правый конец регулярный
    if allow_right_endpoint:
        for m_key, m_name in (
            ("simpson", "Метод Симпсона (удвоение δS ≤ ε)"),
            ("trapezoid", "Метод трапеций (удвоение δS ≤ ε)"),
        ):
            tbl = _doubling_accuracy_table(
                f, a, b, eps_rel, method=m_key, offset=offset, scale=scale, exact=exact, n_start=2
            )
            val = tbl["final_value"]
            abs_err, rel_err = _compute_errors(val, exact)
            note = f"ε={eps_rel} (n={tbl['final_n']})" if tbl["converged"] else f"ε={eps_rel} (n={tbl['final_n']}, лимит)"
            items.append(
                {
                    "id": f"doubling_{m_key}",
                    "algo": "Переменный (удвоение N)",
                    "methodName": m_name,
                    "n": tbl["final_n"],
                    "step": note,
                    "result": val,
                    "exact": exact,
                    "abs_error": abs_err,
                    "rel_error": rel_err,
                    "delta_s": tbl["final_delta_s"],
                }
            )

    # Переменные алгоритмы из math_engine.py (на базе левых прямоугольников)
    eps_abs_for_raw = max(eps_rel * abs(exact / scale) if abs(scale) > 1e-15 else eps_rel, 1e-10)
    res_runge_raw, n_runge, runge_err = me.runge_algorithm_left_rect(f, a, b, eps_abs_for_raw)
    val_runge = offset + scale * res_runge_raw
    abs_r, rel_r = _compute_errors(val_runge, exact)
    items.append(
        {
            "id": "runge_left",
            "algo": "Переменный (Рунге)",
            "methodName": "Левые прямоугольники",
            "n": n_runge,
            "step": f"ε={eps_rel} (n={n_runge}" + (", лимит)" if runge_err > eps_abs_for_raw else ")"),
            "result": val_runge,
            "exact": exact,
            "abs_error": abs_r,
            "rel_error": rel_r,
        }
    )

    res_adap_raw, segs, evals = me.adaptive_algorithm_left_rect(
        f, a, b, eps_abs_for_raw, h_start=(b - a) / 8.0, return_segments=False
    )
    val_adap = offset + scale * res_adap_raw
    abs_a, rel_a = _compute_errors(val_adap, exact)
    items.append(
        {
            "id": "adaptive_left",
            "algo": "Переменный (Адаптивный)",
            "methodName": "Левые прямоугольники",
            "n": segs,
            "step": f"ε={eps_rel} (уч={segs}, f()={evals})",
            "result": val_adap,
            "exact": exact,
            "abs_error": abs_a,
            "rel_error": rel_a,
        }
    )

    return items


def solve_bolide(
    r_earth_km: float = DEFAULT_R_EARTH_KM,
    r_ratio: float = DEFAULT_R_RATIO,
    g: float = DEFAULT_G,
    n: int = 16,
    eps: float = 0.001,
    strategy: str = "regularization_1",
    cutoff_rel: float = 1e-4,
):
    """
    Лабораторная работа №1, Задача 1: «Полёт болида».
    Время падения тела под действием ускорения k/r^2 (k = -g * r_зем^2)
    с расстояния R = r_ratio * r_зем до поверхности Земли r_зем.
    Интеграл с особенностью на верхнем пределе r = R:
        t = ∫[r_зем..R] sqrt(r * R / (2 * g * r_зем^2 * (R - r))) dr
    """
    if r_earth_km <= 0 or r_ratio <= 1.0 or g <= 0:
        raise ValueError("Параметры должны удовлетворять условиям: r_земли > 0, R/r_земли > 1, g > 0")
    if not (0.0 < cutoff_rel < 0.5):
        raise ValueError("Параметр отсечения δ должен находиться в интервале (0; 0.5)")

    r_earth = r_earth_km * 1000.0  # в метрах
    R = r_ratio * r_earth          # в метрах
    u0 = 1.0 / r_ratio             # безразмерный нижний предел u = r / R

    # Коэффициент перевода безразмерного интеграла в часы:
    # t [с] = K_sec * ∫[u0..1] sqrt(u / (1 - u)) du,  где K_sec = (R / r_зем) * sqrt(R / (2g))
    k_sec = r_ratio * math.sqrt(R / (2.0 * g))
    k_hours = k_sec / 3600.0

    # Точное аналитическое решение (Болид_Стр_3..4.jpg):
    phi1 = math.asin(math.sqrt(u0))
    phi2 = math.pi / 2.0
    exact_dimless = phi2 - phi1 + 0.5 * math.sin(2.0 * phi1)
    exact_sec = k_sec * exact_dimless
    exact_hours = k_hours * exact_dimless
    exact_days = exact_hours / 24.0

    # Выбираем стратегию обработки особенности в u = 1 (r = R)
    # Работаем в безразмерной координате u = r / R ∈ [u0, 1], умножая на k_hours (часы)
    if strategy == "regularization_1":
        # φ₁(u) = f(1) + f'(1)(u - 1) = 1 + (u - 1)/2 для f(u) = sqrt(u)
        # (sqrt(u) - 1 - (u - 1)/2) / sqrt(1 - u) = - (1 - u)^(3/2) / (2 * (1 + sqrt(u))^2)
        def integrand(u):
            one_minus_u = max(0.0, 1.0 - u)
            return -(one_minus_u ** 1.5) / (2.0 * ((1.0 + math.sqrt(u)) ** 2))

        analyt_dimless = 2.0 * math.sqrt(1.0 - u0) - ((1.0 - u0) ** 1.5) / 3.0
        a_int, b_int = u0, 1.0
        offset_hours = k_hours * analyt_dimless
        scale_hours = k_hours
        strategy_title = "Регуляризация 1-го порядка (ряд Тейлора φ(r) = f(R) + f'(R)(r − R))"
        formula_for_integrator = f"{k_hours:.10f} * (-(1 - x)^(3/2) / (2 * (1 + sqrt(x))^2))"
        formula_note = (
            f"Регулярная часть интеграла в безразмерной координате x = r/R ∈ [{u0:.6f}; 1] (в часах); "
            f"аналитическая часть t_ан = {offset_hours:.6f} ч прибавляется к результату."
        )
        allow_right = True

    elif strategy == "regularization_0":
        # φ₀(u) = f(1) = 1 для f(u) = sqrt(u)
        # (sqrt(u) - 1) / sqrt(1 - u) = -sqrt(1 - u) / (1 + sqrt(u))
        def integrand(u):
            one_minus_u = max(0.0, 1.0 - u)
            return -math.sqrt(one_minus_u) / (1.0 + math.sqrt(u))

        analyt_dimless = 2.0 * math.sqrt(1.0 - u0)
        a_int, b_int = u0, 1.0
        offset_hours = k_hours * analyt_dimless
        scale_hours = k_hours
        strategy_title = "Регуляризация 0-го порядка (выделение особенности φ(r) = f(R))"
        formula_for_integrator = f"{k_hours:.10f} * (-sqrt(1 - x) / (1 + sqrt(x)))"
        formula_note = (
            f"Регулярная часть интеграла в координате x = r/R ∈ [{u0:.6f}; 1] (в часах); "
            f"аналитическая часть t_ан = {offset_hours:.6f} ч прибавляется к результату."
        )
        allow_right = True

    elif strategy == "cutoff":
        # Отсечение верхнего предела: u ∈ [u0, 1 - cutoff_rel]
        def integrand(u):
            return math.sqrt(u / (1.0 - u))

        analyt_dimless = 0.0
        a_int, b_int = u0, 1.0 - cutoff_rel
        offset_hours = 0.0
        scale_hours = k_hours
        strategy_title = f"Отсечение особенности (верхний предел R·(1 − {cutoff_rel:g}))"
        formula_for_integrator = f"{k_hours:.10f} * sqrt(x / (1 - x))"
        formula_note = (
            f"Непосредственное интегрирование на усечённом отрезке x = r/R ∈ [{u0:.6f}; {b_int:.8f}] (в часах)."
        )
        allow_right = True

    elif strategy == "substitution":
        # Тригонометрическая замена r = R * sin^2(phi): ∫[phi1..pi/2] 2*sin^2(phi) dphi
        def integrand(phi):
            return 2.0 * (math.sin(phi) ** 2)

        analyt_dimless = 0.0
        a_int, b_int = phi1, phi2
        offset_hours = 0.0
        scale_hours = k_hours
        strategy_title = "Тригонометрическая замена r = R·sin²(φ) (из конспекта «Болид»)"
        formula_for_integrator = f"{k_hours:.10f} * 2 * sin(x)^2"
        formula_note = (
            f"Гладкий интеграл после замены x = φ ∈ [{phi1:.6f}; {phi2:.6f}] (результат сразу в часах)."
        )
        allow_right = True

    else:
        raise ValueError(
            "Неизвестная стратегия. Допустимы: 'regularization_1', 'regularization_0', 'cutoff', 'substitution'"
        )

    methods = _run_all_methods(
        integrand,
        a_int,
        b_int,
        n=n,
        eps_rel=eps,
        exact=exact_hours,
        offset=offset_hours,
        scale=scale_hours,
        allow_right_endpoint=allow_right,
    )

    doubling_simpson = _doubling_accuracy_table(
        integrand,
        a_int,
        b_int,
        eps=eps,
        method="simpson",
        offset=offset_hours,
        scale=scale_hours,
        exact=exact_hours,
        n_start=2,
    )

    # Сравнение всех 4 стратегий при текущем n (по Симпсону) и числа узлов для заданной точности eps
    strategy_comparison = []
    for st_id, st_label, st_fn, st_a, st_b, st_off in (
        (
            "regularization_1",
            "Регуляризация 1-го пор. (Тейлор)",
            lambda u: -(max(0.0, 1.0 - u) ** 1.5) / (2.0 * ((1.0 + math.sqrt(u)) ** 2)),
            u0,
            1.0,
            k_hours * (2.0 * math.sqrt(1.0 - u0) - ((1.0 - u0) ** 1.5) / 3.0),
        ),
        (
            "regularization_0",
            "Регуляризация 0-го пор. (φ = √R)",
            lambda u: -math.sqrt(max(0.0, 1.0 - u)) / (1.0 + math.sqrt(u)),
            u0,
            1.0,
            k_hours * (2.0 * math.sqrt(1.0 - u0)),
        ),
        (
            "cutoff_1e3",
            "Отсечение (δ = 10⁻³)",
            lambda u: math.sqrt(u / (1.0 - u)),
            u0,
            1.0 - 1e-3,
            0.0,
        ),
        (
            "cutoff_1e4",
            "Отсечение (δ = 10⁻⁴)",
            lambda u: math.sqrt(u / (1.0 - u)),
            u0,
            1.0 - 1e-4,
            0.0,
        ),
        (
            "cutoff_1e6",
            "Отсечение (δ = 10⁻⁶)",
            lambda u: math.sqrt(u / (1.0 - u)),
            u0,
            1.0 - 1e-6,
            0.0,
        ),
        (
            "substitution",
            "Тригонометрическая замена",
            lambda phi: 2.0 * (math.sin(phi) ** 2),
            phi1,
            phi2,
            0.0,
        ),
    ):
        n_even = n if n % 2 == 0 else n + 1
        val_n = st_off + k_hours * me.simpson(st_fn, st_a, st_b, n_even)
        abs_e, rel_e = _compute_errors(val_n, exact_hours)
        dbl = _doubling_accuracy_table(
            st_fn, st_a, st_b, eps=eps, method="simpson", offset=st_off, scale=k_hours, exact=exact_hours, n_start=2
        )
        abs_d, rel_d = _compute_errors(dbl["final_value"], exact_hours)
        strategy_comparison.append(
            {
                "id": st_id,
                "label": st_label,
                "simpson_n": n_even,
                "value_at_n": val_n,
                "abs_error_at_n": abs_e,
                "rel_error_at_n": rel_e,
                "doubling_n": dbl["final_n"],
                "doubling_value": dbl["final_value"],
                "doubling_rel_error": rel_d,
                "doubling_abs_error": abs_d,
                "doubling_converged": dbl["converged"],
            }
        )

    # Точки для графика: исходная подынтегральная функция (с особенностью) и регулярная часть
    plot_points = []
    num_pts = 120
    for i in range(num_pts + 1):
        frac = i / num_pts
        x_val = a_int + (b_int - a_int) * frac
        y_reg = scale_hours * integrand(x_val)
        # Для наглядности также считаем профиль исходной функции в координате u ∈ [u0, 0.995]
        u_raw = u0 + (0.992 - u0) * frac
        y_raw = k_hours * math.sqrt(u_raw / (1.0 - u_raw))
        plot_points.append(
            {
                "x": x_val,
                "y": y_reg,
                "u_raw": u_raw,
                "y_raw": y_raw,
            }
        )

    return {
        "task": "bolide",
        "params": {
            "r_earth_km": r_earth_km,
            "r_earth_m": r_earth,
            "r_ratio": r_ratio,
            "R_m": R,
            "R_km": R / 1000.0,
            "g": g,
            "u0": u0,
            "phi1_rad": phi1,
            "phi1_deg": math.degrees(phi1),
            "k_sec": k_sec,
            "k_hours": k_hours,
            "n": n,
            "eps": eps,
            "strategy": strategy,
            "strategy_title": strategy_title,
            "cutoff_rel": cutoff_rel,
        },
        "exact": {
            "seconds": exact_sec,
            "hours": exact_hours,
            "days": exact_days,
            "dimless": exact_dimless,
            "analytical_part_hours": offset_hours,
            "regular_part_exact_hours": exact_hours - offset_hours,
        },
        "integrator_bridge": {
            "func": formula_for_integrator,
            "a": a_int,
            "b": b_int,
            "offset_hours": offset_hours,
            "note": formula_note,
        },
        "methods": methods,
        "doubling_simpson": doubling_simpson,
        "strategy_comparison": strategy_comparison,
        "plot_points": plot_points,
    }


def solve_catenary_volume(
    a_param: float = 1.0,
    b_limit: float = 1.0,
    n: int = 16,
    eps: float = 0.001,
):
    """
    Лабораторная работа №1, Задача 2: «Объём тела вращения (цепная линия)».
    Вращение кривой y = (a/2) * (e^(x/a) + e^(-x/a)) вокруг оси Ox на [0, b]:
        V = π * ∫[0..b] y(x)^2 dx = (π * a^2 / 4) * (2b + a * sh(2b / a))
    """
    if a_param <= 0:
        raise ValueError("Параметр цепной линии a должен быть строго положительным (a > 0)")
    if b_limit <= 0:
        raise ValueError("Верхний предел интегрирования b должен быть строго положительным (b > 0)")

    # Подынтегральная функция V'(x) = π * y(x)^2
    def y_curve(x: float) -> float:
        return 0.5 * a_param * (math.exp(x / a_param) + math.exp(-x / a_param))

    def integrand(x: float) -> float:
        y = y_curve(x)
        return math.pi * y * y

    # Аналитическое решение (и проверка через SymPy)
    exact_closed = (math.pi * (a_param ** 2) / 4.0) * (
        2.0 * b_limit + a_param * math.sinh(2.0 * b_limit / a_param)
    )

    x_sym = sp.Symbol("x", real=True)
    a_sym = sp.nsimplify(a_param, rational=False)
    b_sym = sp.nsimplify(b_limit, rational=False)
    expr_sym = sp.pi * (a_sym / 2 * (sp.exp(x_sym / a_sym) + sp.exp(-x_sym / a_sym))) ** 2
    sympy_exact = float(sp.integrate(expr_sym, (x_sym, 0, b_sym)).evalf())

    methods = _run_all_methods(
        integrand,
        0.0,
        b_limit,
        n=n,
        eps_rel=eps,
        exact=exact_closed,
        offset=0.0,
        scale=1.0,
        allow_right_endpoint=True,
    )

    doubling_simpson = _doubling_accuracy_table(
        integrand,
        0.0,
        b_limit,
        eps=eps,
        method="simpson",
        offset=0.0,
        scale=1.0,
        exact=exact_closed,
        n_start=2,
    )
    doubling_trapezoid = _doubling_accuracy_table(
        integrand,
        0.0,
        b_limit,
        eps=eps,
        method="trapezoid",
        offset=0.0,
        scale=1.0,
        exact=exact_closed,
        n_start=2,
    )

    # Точки для визуализации профиля цепной линии y(x) и площади сечения Q(x) = π y(x)^2
    profile_points = []
    num_pts = 80
    for i in range(num_pts + 1):
        xv = b_limit * (i / num_pts)
        yv = y_curve(xv)
        profile_points.append(
            {
                "x": xv,
                "y": yv,
                "area": math.pi * yv * yv,
            }
        )

    # Строка функции для вкладки «∫ Интегралы»
    a_str = f"{a_param:g}"
    if abs(a_param - 1.0) < 1e-12:
        formula_for_integrator = "pi * ((exp(x) + exp(-x)) / 2)^2"
    else:
        formula_for_integrator = f"pi * (({a_str} / 2) * (exp(x / {a_str}) + exp(-x / {a_str})))^2"

    return {
        "task": "catenary",
        "params": {
            "a_param": a_param,
            "b_limit": b_limit,
            "n": n,
            "eps": eps,
            "y_at_0": y_curve(0.0),
            "y_at_b": y_curve(b_limit),
        },
        "exact": {
            "volume": exact_closed,
            "sympy_volume": sympy_exact,
            "formula_closed": "V = (π·a² / 4)·(2b + a·sh(2b/a))",
        },
        "integrator_bridge": {
            "func": formula_for_integrator,
            "a": 0.0,
            "b": b_limit,
            "note": f"Точный интеграл объёма тела вращения на [0; {b_limit:g}] при a = {a_str}.",
        },
        "methods": methods,
        "doubling_simpson": doubling_simpson,
        "doubling_trapezoid": doubling_trapezoid,
        "profile_points": profile_points,
    }
