---
title: "I made my dead Amazfit watch talk to my AI agent"
date: "2026-12-07"
description: "Zepp stopped pairing my Bip U Pro, so I moved it to Gadgetbridge, found out the Alexa button just streams audio to the phone, and pointed it at my own agent instead."
---

My Amazfit Bip U Pro was dead without being broken. The battery was fine and the screen was fine. But the Zepp app wanted to pair it through Amazfit's servers, and that just stopped working. A watch that can't pair is a watch that only tells the time.

That annoyed me more than it should have. I paid for this watch. It sits on my wrist and talks to my phone. If I own the hardware, I'm going to use it, whether or not some server somewhere still wants to talk to it.

Now it does more than it ever did. I press the Alexa button, ask something, and a few seconds later the answer from my own AI agent shows up on my wrist. Amazon isn't involved at all.

<img src="/images/blog/amazfit-alexa/watch-screens.jpg" alt="A drawing of the watch, first listening, then showing an answer from my agent" width="440">

*A drawing of what the watch shows, not a photo.*

## Getting it off Zepp

Gadgetbridge is an open source app that replaces Zepp and a bunch of other watch apps. It doesn't even ask for internet access, so your health data stays on the phone.

To talk to an Amazfit watch it needs the watch's auth key, a secret the watch and Zepp agreed on when they were paired. The key is stored on Zepp's servers, and the usual tools fetch it by logging in with your email and password. I had signed up with Google, so those tools were no use.

What worked was a little script from the Gadgetbridge docs that you run in your browser's console while logged in at watchface.zepp.com. It asks Zepp for your devices the same way the website does, and the key is right there in the answer.

Then Gadgetbridge sat on "looking for device" forever. It started working once I force stopped Zepp and made Android forget the watch. After that the watch was back. Notifications, steps, heart rate, all of it.

## The watch has a microphone

The Bip U Pro has an Alexa app. I don't use Alexa, but I do have an AI agent called Hermes running on a server, and I talk to it on WhatsApp. So the question was obvious. Could I talk to Hermes from my watch?

It turns out the watch is pretty dumb about Alexa, which is great news. It doesn't understand speech and it has no internet. It just records you, compresses the audio with Opus, and streams it to the phone over Bluetooth. The Zepp app did everything else. It sent the audio to Amazon and sent the answer back to the watch as text.

Gadgetbridge doesn't do any of that, so the Alexa screen says "connecting" and then "network error". But if something on the phone answers the watch the way Zepp did, the watch doesn't care who is behind it.

## The five second mystery

Getting the watch to start listening was easy. You answer its START message with a short acknowledgement and it says "listening".

Then it got weird. The watch would listen, send nothing for five seconds, then dump about two seconds of audio in one burst and show "network error". Every single time.

I tried everything I could think of. Different replies, extra commands, faster Bluetooth settings, connecting from my PC directly with the phone's Bluetooth turned off. Same five seconds, same burst, same error.

So I took the official Zepp app apart to see how it talks to the watch. Messages between the phone and the watch are cut into chunks, and some chunks ask for a receipt. The watch's START message is one of them.

Gadgetbridge does send a receipt. It just sends the five byte version that newer Zepp OS watches use. This watch is older and expects four bytes. It got a receipt it didn't understand, decided the connection was bad, buffered the audio and gave up.

The Zepp app has both versions in it. When I sent the four byte one, the watch streamed my voice live from the first second. That was a good moment.

```
04 <handle> 01 <chunk number>      what this watch wants
04 00 <handle> 01 00               what it was getting
```

<img src="/images/blog/amazfit-alexa/receipt-bug.jpg" alt="Diagram comparing the five byte receipt, which ends in a network error, with the four byte receipt, which streams live" width="440">

## Making it useful

Knowing the protocol is one thing. I wanted it to work without my laptop.

So I wrote a small Android app called Hermes Watch. Android only lets one app hold the Bluetooth connection to a watch, and that's Gadgetbridge. Luckily Gadgetbridge has a BLE Intent API, which passes everything the watch sends to other apps as Android broadcasts and lets them write back the same way. The app never touches Bluetooth itself, and it doesn't need root.

When I ask something, this is what happens.

1. The watch streams my voice to the app through Gadgetbridge.
2. When I stop talking, the app tells the watch to show its thinking animation.
3. It wraps the audio in a normal Ogg file and sends it to a small plugin on my server.
4. The plugin turns it into text with Whisper and asks Hermes.
5. The answer goes back to the watch screen. The whole exchange also lands in my WhatsApp chat with Hermes.

<img src="/images/blog/amazfit-alexa/how-it-works.jpg" alt="Diagram of the chain from the watch through Gadgetbridge, the app and the server plugin to Hermes, with the answer going back to the watch" width="440">

A short question takes about five to fifteen seconds from when I stop talking to when the answer is on my wrist.

The app keeps a history of what I asked and what came back, and it checks every link in the chain when I press Save & start, so I can see straight away which part is broken.

<img src="/images/blog/amazfit-alexa/app-home.jpg" alt="The Hermes Watch home screen with status lights and a few conversations" width="300"> <img src="/images/blog/amazfit-alexa/app-settings.jpg" alt="The Hermes Watch settings screen with a live log under the Save and start button" width="300">

*Left, a mockup of the home screen with demo conversations. Right, the real settings screen, with my server address blurred.*

There is also a debug page. It can resend the last recording, play it back, buzz the watch, and show the raw traffic between the phone and the watch in hex. That page saved me a lot of guessing.

<img src="/images/blog/amazfit-alexa/app-debug.jpg" alt="The debug page of the app with tool buttons and a log" width="300">

## What the watch can take

I found two limits by testing.

The screen shows about 630 bytes of text, then cuts it off. I sent it a long numbered test text, and it stopped at number 31. So the plugin asks Hermes for a short paragraph first, and the full answer goes to WhatsApp.

The watch also only waits so long. After a while of thinking it gives up and shows "network busy". I think the limit is around half a minute. For questions that need real research, the watch gets "working on it" and the answer shows up in WhatsApp instead.

## The green light that wouldn't turn off

Along the way I made an air mouse out of the watch's accelerometer. Tilt to move, flick to click. It's rough, but it works.

Later the green light on the back of the watch stayed on, even with the watch lying on the desk. That light belongs to the heart rate sensor. My best guess is that the command I used to start the accelerometer stream switches the heart rate sensor on too, and a session that didn't exit cleanly never switched it off again. Sending the stop command is the fix.

The app now tries to start the accelerometer on its own, and every live sensor switches itself off after two minutes.

## Own your stuff

None of this needed root, custom firmware or anyone's permission. The watch was always capable of all of it. It just needed something on the other end that wasn't a server that had stopped caring. That's how I think about every gadget I own now. If I own the hardware, I get to decide what it does.

## The code

Everything is in [the repo on GitHub](https://github.com/animeshchaudhri/amazefit-bip-u-pro). The Android app, the server plugin, a byte by byte guide to how the Alexa feature works, and my notes on everything else I found. If you have one of these watches in a drawer, it might be worth taking out again.
