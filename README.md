# Company search

Open `index.html` in a browser or serve this directory on any static host. All assets are local. Searches stay in the browser.

The directory contains 600 fictional FileSure records. There are 424 distinct current names, and 90 records have former names. Compare state, incorporation date and company number to distinguish identical names. Select a result for the paid-up capital and a copyable company number.

Try searching for `Everlien Foods` to find Quillon Agro India Private Limited through a misspelled former name. Searching for `Manthan Logistics Pvt Ltd` returns five registrations with the same name.

## Refresh the directory

Run `python3 import.py companies.csv` with Python 3.9+ after replacing the CSV, or supply the path to a new file with the same seven columns. The importer validates 600 unique company numbers, parses dates and capital, preserves the original download and writes the browser data to `data.js`. Commit both files together.

## How a search works

1. Normalize punctuation, case, accents and common legal abbreviations once per record.
2. Apply both selected filters before matching. An empty query lists eligible records alphabetically.
3. Rank exact identifiers and names ahead of partial matches. For spelling mistakes use bounded optimal string alignment distance per word. A swap costs one edit. Short tokens below four characters require a literal match to avoid excessive noise.
4. Keep the strongest match per record, including the former name if it won. Display ten results at a time. Selecting a row opens the record.

The linear scan keeps ranking easy to inspect at 600 rows. Similar identifiers can appear as suggestions, so verify the full number in the detail view. Inputs over 160 characters show guidance.

## Checks

Run `node --test search.test.js` with Node 20 or newer. The tests cover all current names, former names and company numbers, a simulated typo in every identifier, similar names, combined filters and malformed inputs.

Inter is distributed under the SIL Open Font License in `fonts/LICENSE`.
