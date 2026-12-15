type TaggedErrorClass<Tag extends string> = new <Fields extends object = {}>(
  ...args: keyof Fields extends never ? [] : [fields: Fields & { _tag?: never }]
) => Error & { readonly _tag: Tag } & Readonly<Fields>;

export function TaggedError<Tag extends string>(
  tag: Tag,
): TaggedErrorClass<Tag> {
  return class extends Error {
    readonly _tag: Tag;

    constructor(fields: ErrorOptions & { message?: string } = {}) {
      super(fields.message, fields);
      Object.assign(this, fields);
      this.name = tag;
      this._tag = tag;
    }
  } as TaggedErrorClass<Tag>;
}
