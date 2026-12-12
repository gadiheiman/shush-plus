"""מעתיק את הפס העליון המשותף (shared/shushbar.js) לכל אפליקציה, כדי שכל אחת תעבוד גם לבד (גם כ-Artifact).
הרצה: python3 tools/sync_shushbar.py (מתוך שורש המאגר). לא לערוך את העותקים – רק את shared/shushbar.js."""
import shutil, glob, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'shared', 'shushbar.js')
DEST = [os.path.join(ROOT, 'js', 'core', 'shushbar.js'), os.path.join(ROOT, 'hub', 'shushbar.js')] + \
       [os.path.join(d, 'shushbar.js') for d in glob.glob(os.path.join(ROOT, 'apps', '*')) if os.path.isdir(d) and not d.endswith('fundkit')]
for d in DEST:
    shutil.copyfile(SRC, d)
print('הועתק ל-%d מקומות' % len(DEST))
