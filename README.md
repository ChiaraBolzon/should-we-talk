# Should We Talk?

**Find the one person at an event worth talking to, and see exactly why.**

Most networking tools match people who look alike. This one looks for something more useful: what one person needs and the other can actually do. If there is no good reason to talk, it says so.

**[Try it in your browser](https://chiarabolzon.github.io/should-we-talk/)**. Nothing to install.

![A match result: who to talk to, why, and what each person can offer](docs/match.png)

## What you get

- One recommended person, with the reason in plain words
- What you can help them with, and what they can help you with
- Topics to discuss and an opening line
- The evidence behind every claim, marked as profile fact, personal answer or guess

## Who it is for

Event organisers, community managers, partnership teams, and anyone who wants fewer and better conversations at an event.

## Try it

Open **[the live demo](https://chiarabolzon.github.io/should-we-talk/)**. Six invented attendees are already loaded. Under **Who are you?** pick Aoife Kearney, then press **FIND MY PERSON**.

![The home screen with the invented attendees](docs/home.png)

### Run it on your computer

You need [Python](https://www.python.org/downloads/). There is nothing else to install.

1. On this page, click **Code**, then **Download ZIP**, and unzip it.
2. Open a terminal in that folder and run:

   ```bash
   python -m http.server 8765 --bind 127.0.0.1
   ```

3. Open http://localhost:8765 in your browser.

## Use it with real people

1. Choose **Data**, then **Remove demo people**.
2. Press **+ Add person** and paste the person's LinkedIn profile text, or upload the PDF that LinkedIn exports.
3. Check what the app found and correct it.
4. Answer three questions: what are you working on, what do you need, and what can you help with? These count more than job history.

## Privacy

- Profiles stay in your browser, also in the live demo. There is no account, and the app does not send them anywhere.
- The page loads its fonts from Google and, when you upload a PDF, the PDF reader from cdnjs. Neither one receives the profiles.
- The app does not open or scrape LinkedIn. You paste the text yourself.
- Profiles are personal data. Ask people before adding them, and remove them after the event.
- **Data > Export** saves a file with everyone's details. Treat it as private.

## How it decides

There is no AI model inside. It uses fixed rules, so the same profiles always give the same result.

| Evidence | Weight |
|---|---|
| "Right now" answers | 1.0 |
| Current role | 0.6 to 0.8 |
| Past roles | 0.4 to 0.5 |
| Guess based on a job title | 0.2 to 0.4, always marked *inferred* |

A strong match needs at least one stated need that meets a demonstrated skill. Being similar is never enough.

## Limits

- It works with keywords, so it can miss meaning that a person would catch.
- It understands English profiles best.
- Scanned PDFs do not work. Paste the text instead.
- The list lives in one browser. It does not sync between devices.

## For developers

Plain HTML, CSS and JavaScript, with no build step. Run the tests with `node run-tests.js`, or open `/tests.html`.

| File | Role |
|---|---|
| `js/extract.js` | Turns profile text into facts, and keeps guesses separate |
| `js/taxonomy.js` | Topics, markets and types of role. Edit this to fit your sector |
| `js/match.js` | Compares needs with skills and explains the result |
| `js/model.js` | Data shapes, and cleaning of imported files |
| `js/app.js` | The interface |
| `js/demo-data.js` | The invented attendees |

## About

Created by [Chiara Tracey Bolzon](https://www.linkedin.com/in/chiara-tracey-bolzon/), who works in partnerships, events and B2B marketing. I am not a developer: I built this with Claude Code.

Free to use and adapt under the [MIT licence](LICENSE).
