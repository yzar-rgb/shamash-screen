// Shamash: the highlighter itself is served locally; extra languages still load on demand from the outside site.
if (window.Prism && Prism.plugins && Prism.plugins.autoloader) Prism.plugins.autoloader.languages_path = 'https://cdn.jsdelivr.net/npm/prismjs@1.29.0/components/';
