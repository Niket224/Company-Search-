const { test } = require("node:test");
const assert = require("node:assert/strict");
const { indexCompanies, search } = require("./search");
const index = indexCompanies([
  {
    name: "Aarav Steel Private Limited",
    old: ["River Mills"],
    code: "U12345MH2011PTC100001",
    state: "Maharashtra",
    status: "Active",
  },
  {
    name: "Aarav Steels Private Limited",
    old: [],
    code: "U12345MH2011PTC100002",
    state: "Delhi",
    status: "Active",
  },
  {
    name: "River Industries LLP",
    old: [],
    code: "ABC-1234",
    state: "Delhi",
    status: "Strike Off",
  },
]);
test("near twins rank exact legal name first", () => {
  assert.equal(search(index, "Aarav Steels Pvt. Ltd.")[0].item, index[1]);
  assert.equal(search(index, "aarav steel").length, 2);
});
test("transpositions and former names", () => {
  assert.equal(search(index, "Aarva Steel")[0].item, index[0]);
  assert.equal(search(index, "Rvier Mils")[0].alias, "River Mills");
});
test("company numbers with punctuation, case and one typo", () => {
  assert.equal(search(index, "abc1234")[0].item, index[2]);
  assert.equal(search(index, "U12345MH2011PTC100002")[0].item, index[1]);
  assert.equal(search(index, "u12345mh2011ptc100012")[0].item, index[1]);
});
test("both filters apply together and to aliases", () => {
  assert.deepEqual(
    search(index, "", "Delhi", "Active").map((r) => r.item),
    [index[1]],
  );
  assert.equal(search(index, "mills", "Delhi").length, 0);
});
test("empty and malformed input", () => {
  assert.equal(search(index, "   ").length, 3);
  for (const q of ["!!", "zzzzz", "x".repeat(20000)])
    assert.equal(search(index, q).length, 0);
});
test("600 synthetic records can be searched without losing a leading zero", () => {
  const records = indexCompanies(
    Array.from({ length: 600 }, (_, i) => ({
      ...index[0],
      code: "U12345MH2011PTC" + String(i).padStart(6, "0"),
    })),
  );
  assert.equal(search(records, "000599")[0].item, records[599]);
  assert.equal(search(records, "Rvier").length, 600);
});

const records = indexCompanies(require("./data"));
test("all FileSure identifiers rank first, including after a one-character typo", () => {
  assert.equal(records.length, 600);
  for (const item of records) {
    assert.equal(search(records, item.code)[0].item, item);
    assert.equal(search(records, "X" + item.code.slice(1))[0].item, item);
  }
});
test("all identical names and former names remain discoverable", () => {
  for (const item of records) {
    assert(
      search(records, item.name).some(
        (hit) => hit.item === item && hit.score === 0,
      ),
    );
    for (const old of item.old)
      assert(search(records, old).some((hit) => hit.item === item));
  }
});
test("near twins, misspelled alias and intersecting filters", () => {
  assert.equal(
    search(records, "Manthan Logistics Pvt Ltd").filter(
      (hit) => hit.score === 0,
    ).length,
    5,
  );
  assert.equal(
    search(records, "Everlien Foods", "West Bengal", "Active")[0].item.code,
    "U91543WB1991PTC100411",
  );
  assert.equal(search(records, "Everline Foods", "Delhi").length, 0);
});
