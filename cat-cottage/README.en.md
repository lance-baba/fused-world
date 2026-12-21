# Kitty Forgets · Apricot Bay v1.0.1

[Play in English](https://lance-baba.github.io/fused-world/cat-cottage/?lang=en&v=1.0.1) · [中文说明](README.md) · [Listen to the music](evidence/apricot-bay.mp3)

![Title screen, language and sound controls, and the village in English](evidence/english.webp)

## Your first visit

Pick **Chase butterflies** and tap the golden flower. Wait for the cat to reach out, then try the next one. Drag along the rug to lead the butterfly yourself, or press Space to send it to the next bloom. Collect three flowers to keep a photo. You can take your time. A quick catch adds to your streak, but every finished round earns the same first photo.

Try the next two levels for moving flowers. Tomorrow’s flowers will grow in different places. Your photos stay in the book even if you miss a few days.

## Meet your neighbors

- **Keepsakes** has five chapters. Tap one to go there. Try **Borrow a brush** to see two cats groom each other, or **Strike a pose** to take a photo with the camera in the top right.
- **Explore** opens the living room. Tap **Pals** to play tag or pass a ball of yarn. Pick a cat at the top to follow it, or choose **Walk** to explore for yourself. Drag to look around. Use the joystick or WASD to move.
- **Village** opens the map. Tap **Follow** to find a friend, then **Care** to call, feed or pet them. Give them time to respond. After three visits to the same friend, see if they recognize you on a walk.
- **Cottage** opens the small room by the window. Play with the feather, try a box or a mirror, and invite Mochi, Inky and Chestnut to settle in. Find their expressions in the album.

Finish a chase with each of the five cats. When all five chapters are complete, open the letter in **Keepsakes** and download a card with your photos. The petal shower in the living room can be turned off in the book.

## Language, music and saves

Tap **中文 / English** on the title screen, the gear in the cottage or **Journal → Settings** while exploring. Select English or 中文 to switch immediately. Your browser remembers your choice. A link with `?lang=en` or `?lang=zh` opens in that language.

Music starts after you interact. **Music** and **Sound effects** have separate switches. Playback pauses in a hidden tab. Select **Reduce motion** to turn off the falling petals.

Your progress and photos stay in this browser. Before changing devices, choose **Export save** in Settings. In the cottage on the new device, open **Settings → Import save** and choose your JSON file.

## Run locally

The game uses Three.js with WebGPU and a [WebGL 2 option](https://lance-baba.github.io/fused-world/cat-cottage/?backend=webgl2&lang=en&v=1.0.1). To use the [standalone ZIP](https://github.com/lance-baba/fused-world/archive/refs/tags/cat-cottage-web-v1.0.1.zip), extract it and run `python3 -m http.server 8080` in the folder containing index.html. Open [localhost](http://localhost:8080/?lang=en). Browsers need HTTPS or localhost for WebGPU.
