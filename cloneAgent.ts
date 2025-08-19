#!/usr/bin/env node
import { Command } from "commander";
import puppeteer from "puppeteer";
import fs from "fs";
import path from "path";
import OpenAI from "openai";

interface Options {
  output: string;
}

const program = new Command();

program
  .name("site-cloner")
  .description("Clone any website locally using AI")
  .argument("<url>", "Website URL to clone")
  .option("-o, --output <folder>", "Output folder", "cloned-site")
  .action(async (url: string, options: Options) => {
    try {
      const outputDir = path.resolve(process.cwd(), options.output);
      if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir);

      console.log("🚀 Launching browser...");
      const browser = await puppeteer.launch();
      const page = await browser.newPage();
      await page.goto(url, { waitUntil: "networkidle2" });

      console.log("📄 Fetching HTML...");
      const html: string = await page.content();
      await browser.close();

      console.log("🤖 Sending to AI agent...");
      const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

      const aiResponse = await client.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: "You are a website converter that turns dynamic pages into static HTML+CSS."
          },
          {
            role: "user",
            content: `Convert this page HTML into standalone static HTML with inline CSS:\n${html}`
          }
        ]
      });

      const staticHtml = aiResponse.choices[0].message?.content ?? "";

      fs.writeFileSync(path.join(outputDir, "index.html"), staticHtml);
      console.log(`✅ Website cloned into ${outputDir}`);
    } catch (error) {
      console.error("❌ Error:", error);
      process.exit(1);
    }
  });

program.parse(process.argv);
