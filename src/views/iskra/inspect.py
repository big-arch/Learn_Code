"""Local analysis only. Student text is JSON from stdin, never executable code."""
import ast
import json

source = json.loads(input())


def explain_syntax(error):
    message = error.msg
    if isinstance(error, IndentationError):
        return "Проверь отступ. После заголовка блока обычно нужно четыре пробела. В одном блоке выровняй команды по левому краю."
    if "expected ':'" in message:
        return "В конце заголовка блока пропущено двоеточие. Добавь : перед переносом строки."
    if "never closed" in message or "unmatched" in message or "does not match" in message:
        return "Сверь скобки. Каждой открывающей нужна закрывающая того же вида."
    if "unterminated" in message or "invalid character '“'" in message or "invalid character '«'" in message:
        return "Проверь кавычки вокруг текста. Открой и закрой строку одинаковыми прямыми кавычками."
    if "Missing parentheses" in message:
        return "Заключи аргументы print в круглые скобки."
    if "==" in message:
        return "Для сравнения нужен двойной знак ==. Одиночный знак = присваивает значение."
    return "Python не смог разобрать запись. Проверь эту и предыдущую строки. " + message[:120]


def inspect_source():
    try:
        tree = ast.parse(source, filename="snippet")
        # Compile only. This also catches a misplaced return or break.
        compile(tree, "snippet", "exec")
    except SyntaxError as exc:
        return "Строка " + str(exc.lineno or 1) + ". " + explain_syntax(exc)
    except (ValueError, RecursionError):
        return "Слишком сложный фрагмент. Пришли несколько строк вокруг места ошибки."

    for node in ast.walk(tree):
        if isinstance(node, ast.BinOp):
            if (isinstance(node.op, (ast.Div, ast.FloorDiv, ast.Mod))
                    and isinstance(node.right, ast.Constant) and node.right.value == 0):
                return f"Строка {node.lineno}. Делить на ноль нельзя. Проверь значение справа от оператора."
            if isinstance(node.op, ast.Add) and isinstance(node.left, ast.Constant) and isinstance(node.right, ast.Constant):
                types = {type(node.left.value), type(node.right.value)}
                if str in types and types.intersection({int, float}):
                    return f"Строка {node.lineno}. Здесь складываются текст и число. Если нужен расчёт, преобразуй текст в число. Для склейки преврати число в строку с помощью str()."
        if isinstance(node, ast.Call) and isinstance(node.func, ast.Name):
            if node.func.id in ("prnt", "prnit", "pritn", "Print", "pint", "prin", "printt"):
                return f"Строка {node.lineno}. Возможно, имелось в виду print. Проверь порядок букв и регистр в имени функции."
            if (node.func.id == "int" and len(node.args) == 1 and not node.keywords
                    and isinstance(node.args[0], ast.Constant) and isinstance(node.args[0].value, str)):
                try:
                    int(node.args[0].value)
                except ValueError:
                    return f"Строка {node.lineno}. В int() передан текст, который не читается как целое число. Проверь десятичную точку и лишние символы."
    return "Синтаксис верный. Программу я не запускала. Если результат неожиданный, пришли текст ошибки или проверь каждый шаг в редакторе урока."


print(inspect_source())
