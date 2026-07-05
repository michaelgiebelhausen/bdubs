// Extends app.json at config-resolution time so the Mapbox native-SDK download
// token comes from the environment (EAS secret) instead of being committed.
module.exports = ({ config }) => ({
  ...config,
  plugins: [
    ...(config.plugins ?? []),
    [
      "@rnmapbox/maps",
      {
        RNMapboxMapsDownloadToken: process.env.MAPBOX_DOWNLOAD_TOKEN ?? "",
      },
    ],
  ],
});
