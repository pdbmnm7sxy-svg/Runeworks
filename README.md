# Runeworks

Runeworks is a daily puzzle roguelite for Reddit. It runs as HTML, CSS and JavaScript. Workshop saves are stored in the current browser. The UTC date seeds the vault, so players on the same date get the same starting rooms.

## Play in a browser

[Open Runeworks](https://runeworks-daily-vault.greymangrove.chatgpt.site) and choose **Prepare expedition**.

Collect each rune and reach the gate before your steps run out. Use your Tool to change the board, select a boon between rooms, and spend Insight in the Workshop after the run.

To run locally, serve the `client` directory with a static server and open `game.html`. For example, run `python3 -m http.server 8000 --directory client`, then open `http://localhost:8000/game.html`.

## Reddit playtest

1. Install Node.js 24 or later and run `npm ci` in this folder.
2. Run `npx devvit login` with your Reddit developer account.
3. Run `npm run playtest -- r/YOUR_TEST_SUBREDDIT` in a subreddit you moderate. If the app slug is already taken, change `name` in `devvit.json`.
4. Select **Create a Runeworks game post** in the subreddit moderator menu and open the game post.
5. Run `npm run upload` when you're ready to upload the app.

See the [Reddit Developer documentation](https://developers.reddit.com/docs/) for account setup and publishing.
