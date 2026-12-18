const withMdxEnhanced = require("next-mdx-enhanced");

module.exports = withMdxEnhanced({
  defaultLayout: true,
  fileExtensions: ["mdx", "md"],
})({
  pageExtensions: ["js", "jsx", "mdx"],
  webpack: (config, options) => {
    config.module.rules.push({
      test: /\.(png|jpe?g|gif|mp4)$/i,
      use: [
        {
          loader: "file-loader",
          options: {
            publicPath: "/_next",
            name: "static/media/[name].[hash].[ext]",
          },
        },
      ],
    });

    // Some blog post demos run on an experimental React build in their own
    // root. Its packages need to resolve to each other, not the site's React.
    config.plugins.push(
      new options.webpack.NormalModuleReplacementPlugin(
        /^react(-dom)?($|\/)/,
        (resource) => {
          if (/node_modules\/react(-dom)?-experimental\//.test(resource.context)) {
            resource.request = resource.request.replace(
              /^react(-dom)?/,
              "$&-experimental"
            );
          }
        }
      )
    );

    return config;
  },

  redirects() {
    return [
      {
        source: "/framer-motion-course",
        destination: "https://buildui.com/newsletter",
        permanent: false,
      },
    ];
  },
});
