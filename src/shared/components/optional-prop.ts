/**
 * Passes a value that may be `undefined` to an optional Vuetify prop. At runtime this returns the
 * value unchanged, and Vuetify treats `undefined` as "not set".
 *
 * Vuetify 4.4.0 and 4.4.1 dropped `undefined` from their optional prop types, which fails under
 * `exactOptionalPropertyTypes`. Remove this helper once a release contains
 * https://github.com/vuetifyjs/vuetify/pull/23487.
 */
export function optionalProp<T>(value: T | undefined): T {
  return value as T;
}
