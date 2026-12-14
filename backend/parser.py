import math
import re
import mpmath
import sympy as sp


def normalize_math_expression(
    expr_str: str,
    allowed_vars: tuple = ("x",),
    empty_error: str = "Введите подынтегральную функцию f(x)",
) -> str:
    if not expr_str or not str(expr_str).strip():
        raise ValueError(empty_error)
    s = (
        str(expr_str)
        .strip()
        .replace("−", "-")
        .replace("–", "-")
        .replace("—", "-")
        .replace("^", "**")
    )
    # Поддержка неявного умножения без повреждения научной нотации (1e-3) и имён функций с цифрами (log10)
    s = re.sub(r"(\d+(?:\.\d+)?[eE][+-]?\d+)\s*([a-zA-Z(])", r"\1*\2", s)
    s = re.sub(
        r"(?<![a-zA-Z_\d])(\d+(?:\.\d+)?)(?![eE][+-]?\d|\.\d)\s*([a-zA-Z(])",
        r"\1*\2",
        s,
    )
    s = re.sub(r"(\))\s*([a-zA-Z0-9(])", r"\1*\2", s)
    var_pattern = "|".join(re.escape(v) for v in allowed_vars)
    s = re.sub(rf"\b({var_pattern}|pi|PI|e|E)\s*\(", r"\1*(", s)
    s = re.sub(rf"\b({var_pattern}|pi|PI|e|E)\s+(?=[a-zA-Z(])", r"\1*", s)
    return s


def build_sympy_locals(sym_vars: dict) -> dict:
    return {
        **sym_vars,
        "ln": sp.log,
        "log": sp.log,
        "log10": lambda arg: sp.log(arg, 10),
        "sin": sp.sin,
        "cos": sp.cos,
        "tan": sp.tan,
        "asin": sp.asin,
        "acos": sp.acos,
        "atan": sp.atan,
        "sinh": sp.sinh,
        "cosh": sp.cosh,
        "tanh": sp.tanh,
        "exp": sp.exp,
        "sqrt": sp.sqrt,
        "cbrt": sp.cbrt,
        "abs": sp.Abs,
        "pi": sp.pi,
        "PI": sp.pi,
        "e": sp.E,
        "E": sp.E,
    }


def _normalize_expression(func_str: str) -> str:
    return normalize_math_expression(
        func_str,
        allowed_vars=("x",),
        empty_error="Введите подынтегральную функцию f(x)",
    )


def parse_and_evaluate(func_str, a, b):
    if not (math.isfinite(a) and math.isfinite(b)):
        raise ValueError("Пределы интегрирования a и b должны быть конечными числами")

    x = sp.Symbol("x", real=True)
    normalized = _normalize_expression(func_str)
    local_dict = build_sympy_locals({"x": x})

    try:
        expr = sp.sympify(normalized, locals=local_dict)
    except Exception as e:
        raise ValueError(f"Синтаксическая ошибка в записи функции f(x): {e}")

    extra_symbols = expr.free_symbols - {x}
    if extra_symbols:
        names = ", ".join(sorted(str(s) for s in extra_symbols))
        raise ValueError(f"В функции разрешена только переменная x (неизвестные символы: {names})")

    raw_callable = sp.lambdify(x, expr, modules=["math"])

    def f_callable(val):
        try:
            y = float(raw_callable(float(val)))
        except (ValueError, ZeroDivisionError, OverflowError, TypeError) as err:
            raise ValueError(
                f"Функция f(x) не определена в точке x = {val:.6g} (выход из области определения или деление на ноль)"
            ) from err
        if not math.isfinite(y):
            raise ValueError(f"Функция f(x) принимает бесконечное или нечисловое значение в точке x = {val:.6g}")
        return y

    if a == b:
        exact_val = 0.0
    else:
        exact_val = None
        sym_err = None
        try:
            exact_sym = sp.integrate(expr, (x, a, b))
            exact_eval = exact_sym.evalf()
            if getattr(exact_eval, "is_real", True) is False or exact_eval.has(sp.I):
                raise ValueError("Интеграл функции на заданном отрезке принимает комплексное значение (выход из области определения)")
            cand = float(exact_eval)
            if math.isfinite(cand):
                exact_val = cand
        except ValueError:
            raise
        except Exception as err:
            sym_err = err

        # Сверка/резервный эталон через высокоточную квадратуру mpmath (защита от смены ветви корня в SymPy)
        mp_val = None
        try:
            mp_res = mpmath.quad(lambda t: f_callable(float(t)), [float(a), float(b)])
            mp_cand = float(mp_res)
            if math.isfinite(mp_cand):
                mp_val = mp_cand
        except Exception:
            mp_val = None

        if exact_val is None:
            if mp_val is not None:
                exact_val = mp_val
            elif sym_err is not None:
                raise ValueError(f"Не удалось вычислить точное значение интеграла на отрезке [{a}; {b}]: {sym_err}") from sym_err
            else:
                raise ValueError(f"Интеграл расходится или не определён на отрезке [{a}; {b}]")
        elif mp_val is not None and abs(exact_val - mp_val) > 1e-4 * max(1.0, abs(mp_val)):
            exact_val = mp_val

    return f_callable, exact_val
