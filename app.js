const $ = (id) => document.getElementById(id);
const query = $("query"),
  state = $("state"),
  statusFilter = $("status");
const dialog = document.querySelector("dialog");
const index = indexCompanies(registry);
const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});
const dateFormat = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const formatDate = (item) => dateFormat.format(new Date(item.incorporated));
const size = 10;
let page = 0;
for (const select of [state, statusFilter]) {
  for (const value of [...new Set(index.map((item) => item[select.id]))].sort())
    select.add(new Option(value, value));
}
function node(tag, text, cls = "") {
  const element = document.createElement(tag);
  element.className = cls;
  element.textContent = text;
  return element;
}
function details(item) {
  $("title").textContent = item.name;
  const list = dialog.querySelector("dl");
  list.replaceChildren();
  for (const [key, value] of Object.entries({
    "Company number": item.code,
    State: item.state,
    Status: item.status,
    "Former names": item.old.join(" · "),
    Incorporated: formatDate(item),
    "Paid-up capital": currency.format(item.capital),
  })) {
    if (value)
      list.append(node("dt", key.replaceAll("_", " ")), node("dd", value));
  }
  const copy = $("copy");
  copy.textContent = "Copy company number";
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(item.code);
      copy.textContent = "Copied";
    } catch {
      copy.textContent = "Select the number above to copy it";
    }
  };
  dialog.showModal();
}
$("close").onclick = () => dialog.close();
function result({ item, alias }) {
  const row = node("button", "", "grid row");
  const name = node("span", "", "name");
  const parts = item.name.split(/\s+/);
  const initials = node(
    "span",
    parts
      .slice(0, 2)
      .map((p) => p[0])
      .join("")
      .toUpperCase(),
    "logo",
  );
  initials.setAttribute("aria-hidden", "true");
  initials.dataset.color = (item.name.charCodeAt(2) + item.name.length) % 5;
  const label = node("span", item.name);
  label.append(node("small", "Incorporated " + formatDate(item)));
  if (alias || item.old.length)
    label.append(node("small", "Formerly " + (alias || item.old[0])));
  name.append(initials, label);
  const badge = node("span", item.status, "badge");
  badge.dataset.status = item.status.toLowerCase();
  const arrow = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  arrow.innerHTML = '<use href="#arrow"/>';
  row.append(
    name,
    node("span", item.code, "code"),
    node("span", item.state, "state"),
    badge,
    arrow,
  );
  row.onclick = () => details(item);
  return row;
}
function render() {
  const input = query.value;
  const matches = search(index, input, state.value, statusFilter.value);
  const total = matches.length,
    start = page * size;
  $("count").textContent = total + (total === 1 ? " company" : " companies");
  $("clear").hidden = !input;
  $("reset").hidden = !(input || state.value || statusFilter.value);
  $("rows").replaceChildren(...matches.slice(start, start + size).map(result));
  $("empty").hidden = !!total;
  document.querySelector(".head").hidden = !total;
  $("hint").textContent =
    input.length > 160
      ? "Try a shorter name or a company number (up to 160 characters)."
      : state.value || statusFilter.value
        ? "Clear the filters or try a shorter company name."
        : "Check the spelling, try a former name or enter a CIN or LLPIN.";
  document.querySelector("nav").hidden = total <= size;
  $("range").textContent =
    start + 1 + "–" + Math.min(start + size, total) + " of " + total;
  $("prev").disabled = !page;
  $("next").disabled = start + size >= total;
}
function refresh() {
  page = 0;
  render();
}
document.querySelector("form").oninput = refresh;
document.querySelector("form").onsubmit = (e) => {
  e.preventDefault();
  refresh();
};
$("clear").onclick = () => {
  query.value = "";
  refresh();
  query.focus();
};
$("reset").onclick = $("restart").onclick = () => {
  document.querySelector("form").reset();
  refresh();
  query.focus();
};
for (const id of ["prev", "next"])
  $(id).onclick = () => {
    page += id === "next" ? 1 : -1;
    render();
    document.querySelector("form").scrollIntoView({ block: "start" });
  };
render();
