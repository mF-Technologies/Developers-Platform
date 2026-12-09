module.exports = () => ({
  id: 'public-schema',
  decorators: {
    oas3: {
      'remove-jackson-annotations': () => ({
        Schema(schema) {
          delete schema['x-class-extra-annotation'];
          delete schema['x-field-extra-annotation'];
        },
      }),
    },
  },
});
