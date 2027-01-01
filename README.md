# Consumer sourcing tracker

A page that follows Indian consumer brands over time, to help a venture team decide which founders to speak to first.

`index.html` is the tracker, covering 61 companies from public sources. `deconstruct.html` is a detailed case on one of them. `case.html` holds the other detailed cases, one file per company in `data/cases/`, opened as `case.html#foxtale`.

## Put it online

1. Create a repository on GitHub and add these files, keeping the folders as they are.
2. Open Settings, then Pages. Under "Build and deployment", set "Source" to "GitHub Actions". GitHub Pages needs a public repository unless you have a paid plan.
3. Open the Actions tab, choose "Daily update" and run it once. After that it runs every morning at about 8:00 in India, and whenever files are changed, and puts the latest version online each time.

## What updates by itself

- **Headlines** come from the public RSS feeds of Entrackr and Inc42. The page shows them as unread until someone checks them.
- **Shelf numbers** for Blinkit, Zepto and Instamart are read from screenshots taken by hand and added to `data/shelf.json`. Nothing in this repository visits those apps.

Revenue, profit, targets and the short readings are in `data/companies.json`, recent news is in `data/notes.json` and the funds' views are in `data/views.json`. All three are edited by hand after reading the source.

## Add shelf readings

Put the day's readings in a CSV file with these columns, then run `SHELF_CSV_URL=readings.csv node scripts/shelf.mjs`. The same rows can also come from a CSV link saved as a repository secret called `SHELF_CSV_URL`, and the daily job will read it.

    date,app,city,area,search,brand,stock,price,position,sponsored

- `date` is written as 2027-01-02.
- `app` is Blinkit, Zepto or Instamart.
- `search` is the word typed into the app, such as sunscreen.
- `brand` is the company name as it appears on the page.
- `stock` is in, out or unlisted. Use unlisted when the brand was not among the results checked.
- `price`, `position` and `sponsored` (yes or no) can be left empty.

Every row is shown publicly, so use the name of an area and never a home address. If you use a paid provider, check that it allows its data to be displayed.

If a public repository has no activity for 60 days, GitHub may pause the daily run. You can turn it back on from the Actions tab.

## Sources

Dark store readings from July 2026: [The Dark Store Index](https://darkstoreindex.com/data), CC BY 4.0. Other sources are linked beside each figure.
