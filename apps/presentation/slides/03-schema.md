<div class="eyebrow">Основы · Schema&lt;A, I, ...&gt;</div>

# `Schema<Type, Encoded>`

<svg class="zod-vs-schema" viewBox="0 0 600 170" role="img" aria-label="Schema: A <-> I; zod: A <- unknown">
  <defs>
    <marker id="arrow-muted" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M0,0 L10,5 L0,10 z" fill="#a1a1aa" />
    </marker>
    <marker id="arrow-brand" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M0,0 L10,5 L0,10 z" fill="#10b981" />
    </marker>
  </defs>
  <circle cx="100" cy="85" r="60" class="area" />
  <text x="100" y="94" class="letter">A</text>
  <circle cx="500" cy="85" r="60" class="area" />
  <text x="500" y="94" class="letter">I</text>
  <line x1="160" y1="60" x2="440" y2="60" stroke="#10b981" stroke-width="2.5" marker-start="url(#arrow-brand)" marker-end="url(#arrow-brand)" />
  <text x="300" y="48" class="caption brand">Schema: A &lt;-&gt; I</text>
  <line x1="440" y1="112" x2="160" y2="112" stroke="#a1a1aa" stroke-width="2" marker-end="url(#arrow-muted)" />
  <text x="300" y="138" class="caption">zod & co: A &lt;- unknown</text>
</svg>

- схема — только **описание** связи `A <-> I`
- трансформации и все применения получаются из этого описания
- **гонять данные по проводам** — decode на входе и encode на выходе: HTTP, RPC, хранилища
- **рендерить спеки** — OpenAPI, JSON Schema
