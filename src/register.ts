import type { TypeSystem } from './system'

/**
 * Register your type system to get its style, control and field names checked:
 *
 *   declare module 'stupid-styles' {
 *     interface Register { system: typeof ui }
 *   }
 */
// oxlint-disable-next-line typescript/no-empty-object-type
export interface Register {}

type Registered = Register extends { system: infer System } ? System : TypeSystem<string, string, string>

export type VariantName = Registered extends TypeSystem<infer Name, infer _Control, infer _Field> ? Name : string
export type ControlName = Registered extends TypeSystem<infer _Name, infer Control, infer _Field> ? Control : string
export type FieldName = Registered extends TypeSystem<infer _Name, infer _Control, infer Field> ? Field : string
