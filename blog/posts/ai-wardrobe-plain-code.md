---
title: AI looks at my clothes. Plain code picks the outfit.
description: Why my wardrobe assistant uses AI for photos but ordinary scoring for suggestions, and how it runs without a paid AI API.
date: 2026-12-25
for: build
code: https://github.com/FRONTEND-DEV-KAUSHAL/E-wardrobe-MCP-server
---

I wanted to ask one question and get a useful answer: "I am going to a wedding reception in Surat tonight. What can I wear from the clothes I already own?"

An AI assistant can answer that nicely, but it has never seen my cupboard. So I built E-Wardrobe, a small server that Claude, ChatGPT or Gemini can connect to. It uses MCP, a standard way to give an AI assistant tools it can call.

## Who does what

- **Google Drive** keeps the photos. The server only has permission to read them.
- **A small database** keeps the details: category, colours, formality, and when I last wore something.
- **The AI assistant** looks at each photo once and fills in those details.
- **Plain TypeScript** chooses the outfits.

The last one surprises people. If an AI is already in the conversation, why not let it choose?

## Why the choosing is ordinary code

I wanted the same wardrobe and the same question to give the same ranking, and I wanted to know why a shirt was picked. So each outfit gets a score:

| What it checks                            | Effect on the score         |
| ----------------------------------------- | --------------------------- |
| Item is tagged for this occasion          | Goes up                     |
| Too casual or too formal for the event    | Goes down with the distance |
| Wrong season                              | Goes down                   |
| Worn in the last few days                 | Goes down, less each day    |
| Neutral colours with at most one bold one | Goes up                     |
| Three or more bold colours                | Goes down                   |

Every suggestion comes back with its reasons, such as "one accent colour on neutrals". The assistant then explains it in normal language, which is what it is good at.

There is one more rule. The three suggestions cannot share the same shirt, because three outfits built around one shirt is really one suggestion.

## The limit that shaped it

It runs on the free tier of Cloudflare Workers, which allows 10 milliseconds of processing per request. Two choices came from that.

The server never processes a photo. It passes along a small thumbnail and lets the assistant look at it.

It also does not try every combination. It keeps the best eight tops, eight bottoms, four pairs of shoes and three layers, and only combines those.

Because the assistant you already use does the looking, the server needs no paid AI API of its own.

## What it does not do yet

There is one shared password for the whole wardrobe, so it suits one person, not a family. And if a shop removes a product image, clothes added from that link lose their photo.

## The same idea at work

This split is useful well beyond clothes. Let AI read the messy part, such as a photo, an email or a voice note. Keep prices, stock and rules in code that gives the same answer every time.
