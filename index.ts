import {
  writeFileSync,
  mkdirSync,
  existsSync,
  readdirSync,
  readFileSync,
} from "fs";
import { join } from "node:path";
import pascalcase from "pascalcase";

const iconSets = {
  Outline: "node_modules/heroicons/24/outline",
  Solid: "node_modules/heroicons/24/solid",
  Mini: "node_modules/heroicons/20/solid",
  Micro: "node_modules/heroicons/16/solid",
};

const createAstroComponent = (svgContent: string) => {
  // Clean up the SVG content and prepare it for Astro
  const cleanedSvg = svgContent
    .replace(/<!--.*?-->/gs, "") // Remove comments
    .trim();

  return `---
export interface Props extends astroHTML.JSX.SVGAttributes {}
const { ...props } = Astro.props;
---

${cleanedSvg.replace("<svg", "<svg {...props}")}
`;
};

// Store all exports for the main index
const allExports: Record<string, string[]> = {
  Outline: [],
  Solid: [],
  Mini: [],
  Micro: [],
};

// Generate components for each icon set
Object.entries(iconSets).forEach(([type, iconPath]) => {
  const outputDir = join(process.cwd(), "src", "components", type);
  const sourcePath = join(process.cwd(), iconPath);

  if (!existsSync(outputDir)) {
    mkdirSync(outputDir, { recursive: true });
  }

  if (!existsSync(sourcePath)) {
    console.error(`Source path not found: ${sourcePath}`);
    return;
  }

  let count = 0;
  const exports: string[] = [];

  // Read all SVG files from the directory
  const files = readdirSync(sourcePath).filter((file) => file.endsWith(".svg"));

  files.forEach((file) => {
    try {
      const svgContent = readFileSync(join(sourcePath, file), "utf-8");

      // Convert file name to component name
      // e.g., "academic-cap.svg" -> "AcademicCap"
      const iconName = file.replace(".svg", "");
      const componentName = pascalcase(iconName);
      const fullComponentName = `${componentName}${type}`;
      const astroComponent = createAstroComponent(svgContent);

      writeFileSync(
        join(outputDir, `${fullComponentName}.astro`),
        astroComponent
      );

      exports.push(
        `export { default as ${fullComponentName} } from './${fullComponentName}.astro';`
      );
      allExports[type].push(fullComponentName);
      count++;
    } catch (error) {
      console.error(`Error processing ${file}:`, error);
    }
  });

  // Create index file for this icon type
  const indexContent = exports.join("\n") + "\n";
  writeFileSync(join(outputDir, "index.ts"), indexContent);

  console.log(`✓ Generated ${count} ${type} components`);
});

// Create main index.ts at root
const mainIndexPath = join(process.cwd(), "src", "index.ts");
let mainIndexContent = "";

// Export all icons from each type
Object.entries(allExports).forEach(([type, icons]) => {
  mainIndexContent += `// ${type} Icons\n`;
  mainIndexContent += `export {\n`;
  icons.forEach((icon) => {
    mainIndexContent += `  ${icon},\n`;
  });
  mainIndexContent += `} from './components/${type}/index.js';\n\n`;
});

writeFileSync(mainIndexPath, mainIndexContent);

console.log("✓ All components generated successfully!");
console.log(
  `✓ Main index.ts created with ${Object.values(allExports).flat().length} exports`
);
