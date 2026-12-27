# Собирает игру в один HTML-файл без модулей (открывается двойным кликом).
import re, sys, pathlib
root = pathlib.Path(sys.argv[1]); out = pathlib.Path(sys.argv[2])
order = ['config','board','pieces','cataclysms','tutorial','game','render','audio','input','meta','icons','main']
parts = []
for name in order:
    src = (root/'js'/f'{name}.js').read_text()
    pre, exports = [], []
    def imp(m):
        what, mod = m.group(1).strip(), pathlib.Path(m.group(2)).stem
        if what.startswith('* as'):
            return f'const {what[4:].strip()} = M_{mod};'
        return f'const {what} = M_{mod};'
    src = re.sub(r"^import\s+(.+?)\s+from\s+'\./(.+?)';", imp, src, flags=re.M)
    for m in re.finditer(r'^export\s+(?:const|let|function|class)\s+([A-Za-z_$][\w$]*)', src, flags=re.M):
        exports.append(m.group(1))
    src = re.sub(r'^export\s+', '', src, flags=re.M)
    parts.append(f"const M_{name} = (() => {{\n{src}\nreturn {{ {', '.join(exports)} }};\n}})();")
js = '\n'.join(parts)
html = (root/'index.html').read_text()
css = (root/'css'/'style.css').read_text()
html = html.replace('<link rel="stylesheet" href="css/style.css">', f'<style>\n{css}\n</style>')
dbg = 'window.__FORCE_DEBUG = true;\n' if '--debug' in sys.argv else ''
if '--act2' in sys.argv: dbg += 'window.__START_ACT2 = true;\nwindow.__SAVE_PREFIX = "apocblocks-act2";\n'
html = html.replace('<script type="module" src="js/main.js"></script>', f'<script>\n"use strict";\n{dbg}{js}\n</script>')
out.write_text(html)
print(out, len(html))
