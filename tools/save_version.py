# save_version.py -- save one version of the website in its own folder, so that it can always be opened by link
#
#   python tools/save_version.py v15 main "Title of the version" "what changed" "something else that changed"
#
#   v15     name of the new version, the site will be at  versions/v15/
#   main    the commit (or branch, or tag) to save
#
#   step 1   copy every file of that commit into  versions/v15/     (not the old versions, not the pictures of the derivations)
#   step 2   point the copy to the pictures in the main folder       (they are the same for every version, so they are stored once)
#   step 3   add the version to  versions/versions.json              (the page "Versions" reads this list)
#
# See HOW_TO_ADD_A_VERSION.md for the whole list of steps.

import json
import os
import re
import subprocess
import sys

if len(sys.argv) < 4:
    print('use:  python tools/save_version.py v15 main "Title" "what changed" "something else"');
    sys.exit(1);

name = sys.argv[1];
commit = sys.argv[2];
title = sys.argv[3];
changes = sys.argv[4:];

main_folder = os.path.dirname(os.path.dirname(os.path.abspath(__file__)));
os.chdir(main_folder);
new_folder = "versions/" + name;

if os.path.exists(new_folder):
    print(new_folder, "is already there. A saved version is never changed, so pick a new name.");
    sys.exit(1);

# these folders and files are not copied
leave_out = ["hw/", "versions/", "tests/", "tools/", ".git"];

# ---------------------------------------------------------------------------
# step 1 -- copy the files
file_list = subprocess.run(["git", "ls-tree", "-r", "-z", "--name-only", commit], capture_output=True, text=True, check=True).stdout.split("\0");
copied = 0;
for file in file_list:
    if file == "":
        continue;
    skip = False;
    for start in leave_out:
        if file.startswith(start):
            skip = True;
    if file.startswith("tex/"):
        skip = True;              # the typed pages are pictures too
    if file.endswith(".md"):
        skip = True;
    if skip:
        continue;

    data = subprocess.run(["git", "show", commit + ":" + file], capture_output=True, check=True).stdout;
    new_file = new_folder + "/" + file;
    os.makedirs(os.path.dirname(new_file), exist_ok=True);
    with open(new_file, "wb") as f:
        f.write(data);
    copied = copied + 1;

# ---------------------------------------------------------------------------
# step 2 -- the pictures are two folders up
site_file = new_folder + "/js/site.js";
if os.path.exists(site_file):
    # version 15 and later: one line in js/site.js says where the main site is
    with open(site_file, encoding="utf-8", newline="") as f:
        text = f.read();
    new_text = text.replace("const MAIN_SITE = ROOT;", 'const MAIN_SITE = ROOT + "../../";');
    changed_file = site_file;
else:
    # versions 1 to 14: the paths are written inside index.html
    changed_file = new_folder + "/index.html";
    with open(changed_file, encoding="utf-8", newline="") as f:
        text = f.read();
    new_text = re.sub(r"""([`"'(])(hw|tex)/""", r"\1../../\2/", text);

if new_text == text:
    print("could not find the path of the pictures in", changed_file);
    sys.exit(1);
with open(changed_file, "w", encoding="utf-8", newline="") as f:
    f.write(new_text);

# ---------------------------------------------------------------------------
# step 3 -- add it to the list
list_file = "versions/versions.json";
version_list = [];
if os.path.exists(list_file):
    with open(list_file, encoding="utf-8") as f:
        version_list = json.load(f);

date = subprocess.run(["git", "log", "-1", "--format=%ad", "--date=format-local:%Y-%m-%d", commit], capture_output=True, text=True, check=True, env=dict(os.environ, TZ="America/Chicago")).stdout.strip();
full_commit = subprocess.run(["git", "rev-parse", "--short=7", commit], capture_output=True, text=True, check=True).stdout.strip();

# the version that is live now is already in the list (marked "current"), so only fill in its date and commit
found = False;
for version in version_list:
    if version["name"] == name:
        version["date"] = date;
        version["commit"] = full_commit;
        version.pop("current", None);
        found = True;
if not found:
    version_list.append({"name": name, "date": date, "title": title, "changes": changes, "big_step": False, "commit": full_commit});

with open(list_file, "w", encoding="utf-8") as f:
    json.dump(version_list, f, indent=2, ensure_ascii=False);
    f.write("\n");

print("saved", copied, "files in", new_folder);
