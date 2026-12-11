/* eslint-disable no-undef */

/*
 * Bündelt den Seitengenerator (src/site/generate.ts) für Node. Aufruf über „npm run build:site“;
 * das Ergebnis liegt in .site-build/ und schreibt die Seiten nach dist/.
 */
const path = require("path");

module.exports = {
  mode: "production",
  target: "node",
  entry: "./src/site/generate.ts",
  output: {
    path: path.resolve(__dirname, ".site-build"),
    filename: "generate.js",
    clean: true,
  },
  resolve: {
    extensions: [".ts", ".js"],
  },
  module: {
    rules: [
      {
        test: /\.ts$/,
        exclude: /node_modules/,
        use: { loader: "babel-loader" },
      },
    ],
  },
  optimization: { minimize: false },
};
