/* versions.js -- the timeline of all versions. The list is versions/versions.json, newest at the top */
"use strict";

const repository = "https://github.com/shanks0815-git/nanowire-qubit-explorer/tree/";
const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

// "2026-12-24" -> "December 24, 2026"
function get_date_words(date) {
  const parts = date.split("-");
  return months[Number(parts[1]) - 1] + " " + Number(parts[2]) + ", " + parts[0];
}

function get_version_html(version) {
  let folder = version.name + "/";
  let button = "Open " + version.name;
  if (version.current) {
    folder = "../";
    button = "Open the current site";
  }

  let changes = "";
  for (let k = 0; k < version.changes.length; k++) {
    changes = changes + "<li>" + safe_text(version.changes[k]) + "</li>";
  }
  let kind = "version";
  if (version.big_step) {
    kind = "version big";
  }
  let code_link = "";
  if (version.commit) {
    code_link = '<a href="' + repository + version.commit + '">Code</a>';
  }
  return '<article class="' + kind + '">' +
    '<a href="' + folder + '" tabindex="-1" aria-hidden="true"><img loading="lazy" src="pictures/' + version.name + '.jpg" alt=""></a>' +
    '<div><h2><span class="mono">' + version.name + "</span>" + safe_text(version.title) + "</h2><ul>" + changes + "</ul></div>" +
    '<div class="open"><a class="button' + (version.big_step ? " main" : "") + '" href="' + folder + '">' + button + "</a>" + code_link + "</div></article>";
}

async function show_versions() {
  let version_list = [];
  try {
    const answer = await fetch("versions.json", { cache: "no-cache" });
    version_list = await answer.json();
  } catch (error) {
    get("timeline").textContent = "The list of versions could not be loaded. Every version is also in the folder versions/ on GitHub.";
    return;
  }

  let html = "";
  let day = "";
  for (let k = version_list.length - 1; k >= 0; k--) {
    const version = version_list[k];
    let words = "Now";
    if (!version.current) {
      words = get_date_words(version.date);
    }
    if (words !== day) {
      day = words;
      html = html + '<div class="day">' + day + "</div>";
    }
    html = html + get_version_html(version);
  }
  get("timeline").innerHTML = html;
}

show_versions();
