import scrape from 'website-scraper';
async function cloneWebsite(url, outputDir) {
    await scrape({
        urls: [url],
        directory: outputDir,
        recursive: true,
        maxRecursiveDepth: 2, // Adjust depth as needed
        subdirectories: [
            { directory: 'img', extensions: ['.jpg', '.png', '.svg', '.gif'] },
            { directory: 'js', extensions: ['.js'] },
            { directory: 'css', extensions: ['.css'] }
        ]
    });
    console.log(`Website cloned to ${outputDir}`);
}
const url = process.argv[2]; // node dist/clone.js https://example.com
const outputDir = process.argv[11] || 'cloned-website';
if (!url) {
    console.error('Please provide a URL as the first argument.');
    process.exit(1);
}
cloneWebsite(url, outputDir);
