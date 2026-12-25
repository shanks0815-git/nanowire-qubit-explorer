# How to add a version

Every version of the website has its own folder: `versions/v01/`, `versions/v02/`, and so on. A saved version is never changed.
The version that is live now is in the main folder, and it is the last one in `versions/versions.json`, marked `"current": true`.

Say v15 is live and you want to make v16.

**1. Save v15 before you change anything.** In the main folder:

```
python tools/save_version.py v15 main "One page for each CPR"
```

This copies the website from `main` into `versions/v15/`, and fills in its date and commit in the list.

**2. Add v16 to the end of `versions/versions.json`:**

```
{
  "name": "v16",
  "date": "",
  "title": "A short title",
  "changes": ["What changed", "What else changed"],
  "big_step": false,
  "commit": "",
  "current": true
}
```

Use `"big_step": true` for a big step. It gets an outline on the Versions page.

**3. Add a picture** of the new website: `versions/pictures/v16.jpg`, 640 x 400.

**4. Change the website,** then commit and push. Open the Versions page and click both v15 and v16.

The pictures of the derivations (`hw/` and `tex/`) are stored once, in the main folder, and every version uses them. So do not rename or delete them.
