const path = require("node:path");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);
// الأنواع والأقسام والتنسيق مشتركة مع الموقع
config.watchFolders = [path.join(__dirname, "../shared")];
module.exports = config;
