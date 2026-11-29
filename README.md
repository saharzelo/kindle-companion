[![CI](https://github.com/saharzelo/kindle-companion/actions/workflows/ci.yml/badge.svg)](https://github.com/saharzelo/kindle-companion/actions/workflows/ci.yml)

# Lookback

This app, built with Electron and React, allows readers to effortlessly access and manage vocabulary lookups and clippings on their Amazon Kindle device. With its modern and user-friendly interface, readers can easily expand their vocabulary and enhance their language learning experience.

<br>

<table>
  <tr>
    <td><img src="https://user-images.githubusercontent.com/88053021/235351944-b895d752-0b2b-432a-be7d-e21d5d15d7d0.png" width="100%"/></td>
    <td><img src="https://user-images.githubusercontent.com/88053021/235351945-5d7dd54b-2f45-40b4-9258-6d630b86613b.png" width="100%"/></td>
  </tr>
  <tr>
    <td><img src="https://user-images.githubusercontent.com/88053021/235351941-59e48000-8418-48d5-a972-2a450bd67661.png" width="100%"/></td>
    <td><img src="https://user-images.githubusercontent.com/88053021/235351940-3f722cb5-ac31-4711-a1b1-97913fd45084.png" width="100%"/></td>
  </tr>
</table>

## Features

* Cross-platform compatibility
* Access to vocabulary lookups and clippings(wip)
* Save profiles for offline access to lookups and preferences
* View saved words across all Kindle books
* Personalized blocked word lists(wip)
* Custom dictionary lookup (work in progress) with offline and online support
* Export to popular word decks and CSV's(work in progress)

## Installation
Users can download the app for their operating systems from the Kindle-Companion homepage. The app is available for macOS (dmg), Windows (exe), Debian/Ubuntu (.deb/.snap). Developers can also download and run the app by cloning the repository with the following commands:

```
git clone
npm install
npm run dev

(Optional) To compile/build the app:
npm run compile
```

Other scripts: `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`. `npm run compile:mas-dev` and `npm run compile:mas` build the Mac App Store variants (they need Apple signing certificates to run). Requires Node 20.19+ or 22.12+.

## Usage

To use the app, connect your Amazon Kindle device to your computer and launch the app. In the app, select your device from the file browser to access your saved vocabulary builder word lists and clippings. In future versions, the app will automatically detect the device for added convenience.

## Contribution

Contributions are always welcome! Feel free to fork the project, make changes, and submit a pull request.


## Support

If you encounter any issues with the app, please submit an issue on the GitHub repository.
