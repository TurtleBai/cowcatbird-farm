# cowcatbird farm

Your coding agents as little animals on floating islands, inside the T3 Code desktop app.

![The farm by day](docs/plains.jpg)

Every computer is an animal. Every project is its own island. When an agent works, its animal is out there building; when it finishes, it goes home to sleep.

**This is an unofficial fan project. It is not made by, affiliated with, or endorsed by T3 Tools Inc.** T3 Code is their app, and you need it to use the farm for real.

## Two ways to look at it

- **Simple** is what you see first. On the home page every project is a tile, and every reply finished in the last day adds a bale of hay. In the side panel every chat is a line, and its bale grows while it works. Yellow always means a chat needs you.
- **3D farm** is the one in the pictures. The button for it is at the top right, and "Simple" brings you back.

## What you can do in the 3D farm

- See who is working, waiting, stuck or done, on all your connected computers.
- Click an animal to open its chat right next to the farm, and type there as usual.
- Start a new chat in any project, on any computer. Stop, finish or archive one.
- Pick what gets built on each island, from 20 buildings. Chats without a project get a big mix-up house of their own.
- Move the islands around, or pop the farm out to a second screen.
- Change the land: plains, deep forest, winter forest, ocean islands, autumn or cherry blossom, by day or night.

There are eight animals: cow, cat, bird, dog, bunny, frog, penguin and fox.

| Winter forest | Ocean islands | Night |
| --- | --- | --- |
| ![Winter forest](docs/winter.jpg) | ![Ocean islands](docs/ocean.jpg) | ![Night](docs/night.jpg) |

## What it adds to your chats

- **Buddy chat** is a second chat beside the main one. It is a normal chat with its own place in your chat list, and it starts out knowing everything the main chat finished so far. The Buddy button shows and hides it, and the pencil starts another one.
- **Pick by picture**: when a reply shows 2 to 12 pictures, click the ones you want, draw on them or add a note, and send.
- **Your own buttons** sit above the message box while the chat is idle. One click sends the message. The pencil changes them, adds more, or keeps one to a single project.
- **Pictures and videos** is a side panel with everything the agents of a project showed you, grouped by chat. Search it, see only what is new, compare a few side by side, heart or cross things out, leave a note on a moment in a video, and "Tell this chat" puts all of that in the message box.
- **Quiet questions**: when an app or T3 Code asks you something, it waits in a small card in the top right corner instead of covering the whole screen.

Hearts, notes and buttons stay on the computer you made them on.

## Try it without T3 Code

You need [Node](https://nodejs.org).

```
node demo.mjs
```

Open http://127.0.0.1:4791. The agents there are made up. Add things to the address to play with it, such as `?theme=winter&projects=8&animals=fox,frog`.

## Use it in T3 Code

### On a Mac

You need the T3 Code desktop app. Paste this line into Terminal:

```
curl -fsSL https://raw.githubusercontent.com/TurtleBai/cowcatbird-farm/main/mac.sh | bash
```

It puts everything in `cowcatbird-farm` in your home folder and builds the farm there, which takes a few minutes. Then, in T3 Code, choose **View**, then **Use Custom Frontend**, and pick `cowcatbird-farm/cowcatbird-ui`. You only pick it once.

To update the farm, or after T3 Code itself updates, paste the same line again. To keep it in another folder, end the line with `COWCATBIRD_HOME=/that/folder bash` instead of `bash`.

### On Windows, or by hand

You need Git, Node 26 or newer, and the T3 Code desktop app (Windows or Mac).

1. Download this project and run `node build.mjs` in its folder. It gets the source of the T3 Code version you have installed, adds the farm and builds it. The first time takes a few minutes.
2. In T3 Code, choose **View**, then **Use Custom Frontend**, and pick the new `cowcatbird-ui` folder.
3. Your projects are now the home page. It asks which animal each computer is.

After T3 Code updates, run `node build.mjs` again. If T3 changed a spot the farm also changes, the script says so and leaves your current screen alone.

### Setting up a group

To have everyone's computers get the right animal by themselves, copy `crew.example.json` to `crew.json`, fill in the computer names from T3 Code, and build. `crew.json` stays out of Git.

## Is it safe?

The farm only talks to T3 Code itself. It adds no server and no tracking of its own.

## How it is put together

- `web/public/farm` is the farm itself: a plain web page using three.js, with no build step.
- `web/src/cowcatbird` connects it to T3 Code.
- `t3.patch` is the handful of lines changed in T3 Code's own files.

New buildings go in `models2.js` and `buildings.js`, animals in `animals.js` and `homes.js`, trees in `trees.js`, small things in the grass in `finds.js`, and themes in `themes.js`. Try them with `node demo.mjs`.

## License

MIT. See [NOTICES.md](NOTICES.md) for the parts made by others.
