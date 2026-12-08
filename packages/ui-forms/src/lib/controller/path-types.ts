// The paths into a form's values, and what each holds, worked out from the type of the values.

type Place = `${number}`;
// How deep a path may go. A type that refers to itself would have no end.
type Less = [never, 0, 1, 2, 3, 4, 5];
type Leaf = string | number | boolean | bigint | symbol | null | undefined | Date | Blob;

type IsAny<T> = 0 extends 1 & T ? true : false;
/**
 * A form whose values are not typed takes any path, and so does one whose values are a record
 * under any name: its type says no more of its paths than no type does.
 */
type Untyped<T> =
  IsAny<T> extends true ? true : unknown extends T ? true : string extends keyof T ? true : false;

type Deeper<T, Depth extends number> = [Depth] extends [never]
  ? never
  : T extends Leaf
    ? never
    : T extends readonly (infer Entry)[]
      ? Place | `${number}.${Deeper<NonNullable<Entry>, Less[Depth]>}`
      : {
          [Key in keyof T & string]: Key | `${Key}.${Deeper<NonNullable<T[Key]>, Less[Depth]>}`;
        }[keyof T & string];

/** Every dotted path into `Values`. A place in a list is a number: `months.0.value`. */
export type FormPath<Values> = Untyped<Values> extends true ? string : Deeper<Values, 5>;

type Step<T, Key extends string> = T extends readonly (infer Entry)[]
  ? Key extends Place
    ? Entry
    : never
  : Key extends keyof T
    ? T[Key]
    : never;

type At<T, Path extends string> = Path extends `${infer Head}.${infer Rest}`
  ? At<NonNullable<Step<NonNullable<T>, Head>>, Rest>
  : Step<NonNullable<T>, Path>;

/** What `Values` holds at a path. */
export type FormValueAt<Values, Path extends string> =
  Untyped<Values> extends true ? unknown : At<Values, Path>;

type Matching<Values, Kind, Path extends string> = Path extends unknown
  ? [NonNullable<At<Values, Path>>] extends [Kind]
    ? Path
    : never
  : never;

/** The paths whose value is of a kind, `null` and `undefined` aside. */
export type FormPathOf<Values, Kind> =
  Untyped<Values> extends true ? string : Matching<Values, Kind, Deeper<Values, 5>>;

/** What a wired control is given for a path: what the values hold there, `null` aside. */
export type FormFieldValue<Values, Path extends string, Otherwise> =
  Untyped<Values> extends true ? Otherwise : NonNullable<At<Values, Path>>;
