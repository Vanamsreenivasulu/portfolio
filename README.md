# Portfolio Depot

**Sreenivasulu Vanam · Frontend Developer**  
[Résumé](Sreenivasulu-Vanam-Resume.pdf) · [GitHub](https://github.com/vanamsreenivasulu)

Pick one of seven shipping containers. A crane lifts it out of the pile, opens the doors and reveals a section of my portfolio.

![The crane holds an open red container above six colorful containers on a blue grid.](portfolio-preview.jpg)

## Explore the projects

Open **Work** to try each example. Select a thumbnail to see the full-size screenshots.

| Project | What to try |
| --- | --- |
| PrepTrack | Answer a practice question and see the feedback. The gallery shows résumé analysis and interview history. |
| [Simon Game](https://vanamsreenivasulu.github.io/simon-game/) | Watch the pads light up and repeat the sequence as it grows. [Source code](https://github.com/Vanamsreenivasulu/simon-game) |
| [GitHub Finder](https://vanamsreenivasulu.github.io/GitHub-Finder-/) | Filter the sample repositories in the portfolio or open the live app to search for a GitHub user. [Source code](https://github.com/Vanamsreenivasulu/GitHub-Finder-) |

## How the crane works

The scene uses HTML, CSS 3D transforms and vanilla JavaScript. The crane and the container share a position calculation so the grip follows the box as it rotates and changes size. If a visitor makes several selections during a lift, the crane finishes the current move and then fetches the latest selection.

- `index.html` holds the content and the reusable container template.
- `style.css` draws the metal ribs, hinged doors, crane and responsive layout.
- `portfolio.js` positions the containers, sequences the crane and handles keyboard focus.
- `demos.js` runs the project samples and screenshot gallery.

Use **Tab** to move between controls and **Enter** to select one. **Escape** closes the gallery or returns to the introduction. The pause control skips the crane animations. The site also respects the device’s reduced-motion preference.

## Run locally

Open `index.html` in a browser with the other files in the same directory. No build step or API keys are required. The portfolio includes local fallback fonts and their licenses. The live project links and external web fonts use an internet connection.
