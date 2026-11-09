import { assert, describe, expectTypeOf, it } from "@effect/vitest"
import { Context, Effect, Schema } from "effect"
import { Context as ContextX } from "../src/index.ts"

// Internal in `effect`: present at runtime, stripped from its declarations.
const { hasSameCache } = Context as unknown as {
  readonly hasSameCache: (
    self: Context.Context<never>,
    that: Context.Context<never>
  ) => boolean
}

describe("Context.Mixin", () => {
  const A = Context.Service<number>("ContextTest/A")

  class Box {
    readonly value: number
    constructor(value: number) {
      this.value = value
    }
    double() {
      return this.value * 2
    }
    static origin() {
      return 0
    }
  }

  class MyText extends ContextX.Mixin<MyText>("ContextTest/MyText")(Box) {}

  it("stores and retrieves instances as the service", () => {
    const context = Context.make(MyText, new MyText(1))

    assert.strictEqual(Context.get(context, MyText).value, 1)
    assert.strictEqual(Context.get(context, MyText).double(), 2)
  })

  it.effect("yields the wrapped instance from the current context", () =>
    Effect.gen(function*() {
      const text = yield* MyText
      assert.strictEqual(text.value, 2)
      assert.strictEqual(text.double(), 4)
    }).pipe(Effect.provideService(MyText, new MyText(2))))

  it.effect("use and useSync read the wrapped instance", () =>
    Effect.gen(function*() {
      assert.strictEqual(
        yield* MyText.use((text) => Effect.succeed(text.value)),
        3
      )
      assert.strictEqual(yield* MyText.useSync((text) => text.double()), 6)
    }).pipe(Effect.provideService(MyText, new MyText(3))))

  it("preserves the original constructor and instance members", () => {
    const text = new MyText(2)

    assert.isTrue(text instanceof MyText)
    assert.isTrue(text instanceof Box)
    assert.strictEqual(text.constructor, MyText)
    assert.strictEqual(text.value, 2)
    assert.strictEqual(text.double(), 4)
    assert.strictEqual(MyText.origin(), 0)
  })

  it("makes the class a service key without turning instances into Effects", () => {
    assert.isTrue(Context.isKey(MyText))
    assert.isTrue(Effect.isEffect(MyText))
    assert.isFalse(Effect.isEffect(new MyText(1)))
    assert.strictEqual(MyText.key, "ContextTest/MyText")
    assert.strictEqual(MyText.of(new MyText(4)).value, 4)
    assert.strictEqual(
      Context.get(MyText.context(new MyText(5)), MyText).value,
      5
    )
    assert.strictEqual(
      MyText.pipe((service) => service.key),
      "ContextTest/MyText"
    )
  })

  it("does not modify the original class prototype", () => {
    assert.isFalse(Context.isKey(Box))
    assert.isFalse(Effect.isEffect(Box))
    assert.isFalse(Effect.isEffect(new Box(1)))
  })

  it("invalidates the fiber cache when fiberCached is set", () => {
    class CachedText extends ContextX.Mixin<CachedText>(
      "ContextTest/CachedText",
      { fiberCached: true }
    )(Box) {}
    const source = Context.make(A, 1)

    assert.isFalse(
      hasSameCache(
        source,
        Context.add(source, CachedText, new CachedText(1))
      )
    )
    assert.isTrue(
      hasSameCache(source, Context.add(source, MyText, new MyText(1)))
    )
  })

  // Type-level checks, verified by `pnpm typecheck`.
  it("preserves the types of the wrapped class", () => {
    expectTypeOf<ConstructorParameters<typeof MyText>>().toEqualTypeOf<
      [value: number]
    >()
    expectTypeOf(new MyText(1)).toExtend<Box>()
    expectTypeOf(Context.get(Context.make(MyText, new MyText(1)), MyText))
      .toExtend<Box>()
    expectTypeOf(MyText).toExtend<Effect.Effect<MyText, never, MyText>>()
    expectTypeOf(MyText).not.toHaveProperty("make")
  })

  it("supports abstract base classes", () => {
    abstract class AbstractBox {
      readonly value: number
      constructor(value: number) {
        this.value = value
      }
      abstract double(): number
    }

    class ConcreteText extends ContextX.Mixin("ConcreteText")(AbstractBox) {
      double() {
        return this.value * 2
      }
    }

    expectTypeOf<ConstructorParameters<typeof ConcreteText>>().toEqualTypeOf<
      [value: number]
    >()
    expectTypeOf(new ConcreteText(1)).toExtend<AbstractBox>()
    // @ts-expect-error does not implement inherited abstract member double
    class MissingDouble extends ContextX.Mixin("MissingDouble")(AbstractBox) {}
    void MissingDouble
  })
})

describe("Context.Schema", () => {
  const ConfigSchema = Schema.Struct({ port: Schema.Number })

  class Config extends ContextX.Schema<Config>()("ContextTest/Config", ConfigSchema) {}

  it("stores and retrieves the schema type as the service", () => {
    const context = Context.make(Config, { port: 3000 })

    assert.strictEqual(Context.get(context, Config).port, 3000)
  })

  it.effect("yields the service from the current context", () =>
    Effect.gen(function*() {
      const config = yield* Config
      assert.strictEqual(config.port, 3001)
      assert.strictEqual(yield* Config.useSync((config) => config.port), 3001)
    }).pipe(Effect.provideService(Config, { port: 3001 })))

  it("exposes the key and the schema", () => {
    assert.isTrue(Context.isKey(Config))
    assert.strictEqual(Config.key, "ContextTest/Config")
    assert.strictEqual(Config.schema, ConfigSchema)
    assert.deepStrictEqual(
      Schema.decodeUnknownSync(Config.schema)({ port: 1 }),
      Config.of({ port: 1 })
    )
  })

  it("does not share the schema between keys", () => {
    class Other extends ContextX.Schema<Other>()("ContextTest/Other", Schema.String) {}

    assert.strictEqual(Other.schema, Schema.String)
    assert.strictEqual(Config.schema, ConfigSchema)
  })

  it("invalidates the fiber cache when fiberCached is set", () => {
    class CachedConfig extends ContextX.Schema<CachedConfig>()(
      "ContextTest/CachedConfig",
      ConfigSchema,
      { fiberCached: true }
    ) {}
    const source = Context.make(Config, { port: 1 })

    assert.isFalse(
      hasSameCache(source, Context.add(source, CachedConfig, { port: 2 }))
    )
  })

  // Type-level checks, verified by `pnpm typecheck`.
  it("uses the schema type as the service type", () => {
    expectTypeOf(Context.get(Context.make(Config, { port: 1 }), Config))
      .toEqualTypeOf<{ readonly port: number }>()
    expectTypeOf(Config).toExtend<
      Effect.Effect<{ readonly port: number }, never, Config>
    >()
    expectTypeOf(Config.schema).toEqualTypeOf<typeof ConfigSchema>()
  })
})
