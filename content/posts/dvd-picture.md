---
title: "I burned a picture onto a DVD"
date: "2026-12-07"
description: "A ₹1,200 USB drive, six HP discs of swirls, and finally a picture. How you draw on a DVD with plain data, and why being 1 micrometre off ruins it."
---

You can draw a picture on a DVD with a normal DVD burner. No LightScribe, no special discs. Just data.

When I found out, I had to try it. It took six ruined discs, a lot of swirls and one drive falling off the table. But it worked.

<img src="/images/blog/dvd-picture/final-disc.jpg" alt="The finished disc under a light, with the picture showing in rainbow colours" width="400">

## What's inside a DVD

A DVD is two plastic halves, each 0.6 mm thick, glued together.

One half is pressed in a mould that leaves a single spiral groove in it, like a vinyl record. The turns are about 0.74 micrometres apart, so roughly 100 of them fit across one hair. On top of the groove goes a very thin recording layer, then a mirror.

On a DVD-R the recording layer is a dye that burns once. On a DVD+RW it's a metal alloy that can be shiny or dull, and it can switch back.

<img src="/images/blog/dvd-picture/inside-a-dvd.jpg" alt="Diagram: the layers of a DVD, the spiral groove and a close-up of the groove" width="440">

## How a burner writes

The drive follows the groove with a red laser, focused to a spot about a micrometre wide. How strong the laser is decides what happens:

- **Strong:** the spot heats past 500 °C and melts. It cools so fast that it freezes dull instead of turning back into crystal. That dull spot is a mark.
- **Medium:** the spot only warms up, and turns back into shiny crystal. That's how a DVD+RW gets erased.
- **Weak:** nothing changes. A sensor measures how much light bounces back, shiny or dull, and turns it back into data.

On a DVD-R the strong pulse burns the dye instead, and that can't be undone. Either way, all your data ends up as a long line of shiny and dull spots.

<img src="/images/blog/dvd-picture/how-a-laser-writes.jpg" alt="Diagram: the laser writing marks at strong power, erasing at medium power and reading at weak power" width="440">

## How it works

A DVD burner can't draw. It can only write data. But those marks along the spiral change how the disc reflects light.

Some bytes turn into lots of short marks. Others turn into a few long ones. From a distance the first kind looks darker. So if you know exactly where every byte lands on the disc, you can pick dark bytes and light bytes and draw with them.

That's what [DiscImageStudio](https://github.com/JiaFeiMiao-K-Cat/DiscImageStudio) does. You give it a picture and it makes a 4.7 GB disc image whose bytes draw that picture. The drive thinks it's writing a normal file.

One catch: the drive scrambles data before writing it. Scrambling makes any data look random on the disc, which keeps it easy to read. A picture needs the opposite, the same patterns over and over. So the app works backwards and picks bytes that come out as the right pattern after the scrambling.

## The hard part

The spiral on a DVD is about 11.8 km long and goes around about 46,000 times. The app has to know where each of its 2.3 million sectors sits on the disc.

For that it needs three numbers:

- where the spiral starts (the inner radius)
- where it ends (the outer radius)
- how far apart the turns are (the track pitch, about 0.74 micrometres)

These change between disc brands, and even between batches of the same brand. So the app comes with presets that other people measured on their own discs.

If the numbers are slightly off, every byte lands a little away from where it should, and the error adds up with every turn. Start 1.3 micrometres off, about 1/50th the width of a hair, and the picture is twisted a full turn by the outer edge.

That's what a swirl is. The picture got wound around the disc.

<img src="/images/blog/dvd-picture/why-swirls.jpg" alt="Animation frame: a smiley picture twisted into a swirl because the spiral's start was off" width="400">

## My setup

| | |
|---|---|
| Drive | hp CDDVDW TS-L633N, a slim USB drive (₹1,200) |
| Discs | HP DVD-R 16x |
| Software | DiscImageStudio 1.7.0 on Windows 11 |

## Six HP discs of swirls

On the first disc my laptop went to sleep at 1.77 GB out of 4.38. The burn died and the disc had nothing on it. Lesson one: turn off sleep.

The next ones either stopped halfway with drive errors, or finished and showed only dark rings and swirls. No picture.

![Some of the discs I wasted: rainbows and swirls, no picture](/images/blog/dvd-picture/wasted-discs.jpg)

Two things were going wrong.

**The drive.** My drive is made by TSST. The README of [disc-probe](https://github.com/Ashley-QwQ/disc-probe) lists another TSST drive that writes normal discs fine but fails every picture burn with the same error I kept getting (`0xC0AA0301`). Picture data is very unusual data, and some drives just give up on it.

**The numbers.** HP discs use a dye with the code CMC MAG. AM3. I used a preset someone had measured on a Verbatim disc with the same dye. Same dye turned out not to mean same disc.

## Measuring my own disc

disc-probe can measure a disc's spiral by timing reads. It only reads, it never writes. When you ask a drive for a sector, how long it waits depends on where that sector is on the spinning disc. Time enough reads and you can work out the whole spiral.

I measured one of my failed discs, and hit a funny problem. My drive can't read the picture sectors back. The data is valid, but it's the same pattern over and over, the opposite of the random-looking signal the drive expects, and the drive can't follow it. Every time the tool touched one, the drive hung. Drives read in blocks of 16 sectors, so I had to find blocks with no picture data in them at all and measure only those.

The result: the spiral on my disc started 1.3 micrometres away from where the preset said. That alone is about a full turn of twist by the outer edge. That explained the swirls.

I saved my measurement as my own preset. But the drive still wouldn't finish burning the HP discs, and I tried once more on the outer part of a failed disc with no picture to show for it. That was all six discs gone.

## What worked: Verbatim DVD+RW

I gave up on the HP discs and bought a Verbatim DVD+RW 4x pack. Two reasons:

- **It's rewritable.** If a burn goes wrong, I erase it and try again. No more wasted discs.
- **People have already measured this exact disc.** Its dye code is MKM A02 (MKM is Mitsubishi Kagaku Media). The app has a built-in preset for it, and four other people's measurements agree with it to within 0.7°.

These settings worked:

| Setting | Value |
|---|---|
| Disc | Verbatim DVD+RW 4x (MKM A02) |
| Preset | Verbatim DVD+RW (94520 / 95043) |
| DVD compatibility | Off |
| Speed | Auto |
| Picture | Transparent background, bold dark shapes |

The burn wrote every sector. It ended with a timeout error while closing the disc, which doesn't matter: the picture is already written by then.

And the picture was there.

<img src="/images/blog/dvd-picture/final-disc-2.jpg" alt="The burned Verbatim DVD+RW lying on a desk, with the picture showing" width="320">

DVD+RW has weaker contrast than DVD-R. It shows up best under a torch or sunlight, held at an angle.

## Then the drive fell off the table

On the next burn, the drive fell off the table 5 seconds in. The tray popped open and Windows said "The feature page requested is not supported by the device", which is its way of saying the disc disappeared.

Because it's a DVD+RW, nothing was lost. Quick erase, burn again.

## If you want to try this

- Start with a rewritable disc, so you can test as much as you want.
- Check the disc's dye code (its MID) before trusting a preset. The brand on the pack isn't enough. disc-probe shows it with `python -m discprobe disc --drive F:`.
- Turn off sleep before you burn.
- Keep the drive flat and still. Seriously.
- If your drive keeps stopping mid-burn, it might not be your settings. Some drives don't like writing picture data.
- An error at the very end is fine if the log shows every sector was written.

## Closing

All this to draw a picture out of 4.7 GB of data my own drive can't read back. Worth it.
