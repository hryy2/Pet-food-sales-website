module.exports = {
  presets: [
    '@babel/preset-env',
    // Automatic runtime, like CRA: components don't need to import React for JSX.
    ['@babel/preset-react', { runtime: 'automatic' }],
  ],
}
