const topics = [
{ id:1, group:'ASP.NET Core', title:'Short-circuiting middleware', summary:'Decide whether a request continues through the pipeline.', body:`<p>Middleware processes an HTTP request in order. Each component chooses whether to invoke the next component. <strong>Short-circuiting means producing a response without calling next.</strong></p><p>For the maintenance path below, later middleware and the endpoint do not execute. Earlier middleware can still run its code after its own await next returns.</p><p>Examples include cached responses, request rejection, and static files. app.Run registers terminal middleware without a next delegate.</p>`, code:`app.Use(async (context, next) =>
{
    if (context.Request.Path == "/maintenance")
    {
        context.Response.StatusCode = 503;
        await context.Response.WriteAsync("Under maintenance");
        return;
    }
    await next(context);
});`, answer:'Middleware short-circuits by producing a response without calling the next delegate. Downstream middleware and the endpoint are skipped, while upstream middleware can still run response-side code.', nuance:'Setting a status code alone does not short-circuit. Calling next still continues execution.', question:'Middleware sets status 503 and then calls next. Has it short-circuited?', solution:'No. To short-circuit it must skip the next delegate and finish handling the request.', source:'https://learn.microsoft.com/en-us/aspnet/core/fundamentals/middleware/?view=aspnetcore-10.0'},
{ id:2, group:'ASP.NET Core', title:'The five MVC filter types', summary:'Choose the right stage of the action pipeline.', body:`<p>MVC filters operate within controller/action processing.</p><ul><li><strong>Authorization:</strong> determines access; prefer authorization policies over custom authorization filters.</li><li><strong>Resource:</strong> surrounds most MVC processing, including model binding.</li><li><strong>Action:</strong> runs before and after an action and can inspect bound arguments.</li><li><strong>Exception:</strong> handles unhandled exceptions from certain MVC execution stages.</li><li><strong>Result:</strong> runs before and after action-result execution.</li></ul><p>Middleware wraps HTTP processing more broadly. Minimal APIs have a separate endpoint-filter mechanism.</p>`, code:`// An action filter can inspect already-bound arguments.
public void OnActionExecuting(ActionExecutingContext context)
{
    var arguments = context.ActionArguments;
    // Inspect arguments or set context.Result to short-circuit.
}`, answer:'The five main MVC filter types are authorization, resource, action, exception, and result filters. Each targets a different stage. Minimal APIs use endpoint filters.', nuance:'Exception filters do not catch every application exception. Exception-handling middleware has broader coverage.', question:'Where would you inspect already-bound controller arguments, and where would you handle HTTP-wide exceptions?', solution:'Use an action filter for bound action arguments, and exception-handling middleware for broader HTTP pipeline coverage.', source:'https://learn.microsoft.com/en-us/aspnet/core/mvc/controllers/filters?view=aspnetcore-10.0'},
{ id:3, group:'ASP.NET Core', title:'ControllerBase vs Controller', summary:'Choose API helpers or add view functionality.', body:`<p><strong>ControllerBase</strong> supplies HTTP API functionality: Ok, NotFound, BadRequest, model state, and more.</p><p><strong>Controller</strong> inherits from ControllerBase and adds view functionality such as View(). Use ControllerBase for your JSON BFF endpoints; choose Controller for MVC pages that render views.</p>`, code:`[ApiController]
[Route("api/products")]
public class ProductsController : ControllerBase
{
    [HttpGet("{id:int}")]
    public IActionResult Get(int id)
        => Ok(new { Id = id, Name = "Keyboard" });
}

public class ProductsPageController : Controller
{
    public IActionResult Index() => View();
}`, answer:'ControllerBase provides API functionality without view support. Controller inherits from it and adds view-related features. I use ControllerBase for APIs and Controller for MVC pages.', nuance:'Controller can also return JSON; ControllerBase is simply the focused base class when you do not need views.', question:'Which base class fits a JSON BFF? Which fits an action that returns View()?', solution:'ControllerBase for the JSON BFF; Controller for the action rendering a view.', source:'https://learn.microsoft.com/en-us/aspnet/core/web-api/?view=aspnetcore-10.0'},
{ id:4, group:'ASP.NET Core', title:'Minimal APIs at enterprise scale', summary:'Less ceremony still needs structure and conventions.', body:`<p>Minimal APIs define handlers without controller classes. They support dependency injection, authorization, route groups, and endpoint filters, and fit Native AOT scenarios well.</p><p>At scale, establish conventions for endpoint grouping, validation, error responses, metadata, and documentation. Keep business logic in appropriate services. Route groups and feature-specific registration methods prevent a giant Program.cs.</p><p>Controllers provide established conventions and MVC features; Minimal APIs offer flexible composition and less ceremony. Choose based on required features and team consistency.</p>`, code:`var products = app.MapGroup("/products")
    .RequireAuthorization();

products.MapGet("/{id:int}", async (int id, IProductService service) =>
{
    var product = await service.FindAsync(id);
    return product is null
        ? Results.NotFound()
        : Results.Ok(product);
});`, answer:'Minimal APIs reduce ceremony and can be organized modularly. In large applications I establish conventions for grouping, validation, errors, and documentation, then choose based on features and team needs.', nuance:'A large endpoint count does not automatically rule out Minimal APIs. Minimal does not mean unstructured.', question:'Your team has 200 Minimal API endpoints in Program.cs. Must you switch to controllers?', solution:'No. First organize by feature and route groups, extract business logic, and establish conventions. Switch only if required features or team needs justify it.', source:'https://learn.microsoft.com/en-us/aspnet/core/fundamentals/apis?view=aspnetcore-10.0'},
{ id:5, group:'REST & HTTP', title:'The six REST constraints', summary:'REST is an architectural style, beyond HTTP plus JSON.', body:`<ul><li><strong>Client–server:</strong> separate client and server concerns.</li><li><strong>Stateless:</strong> each request carries the context needed to understand it, without a stored client conversation.</li><li><strong>Cacheable:</strong> responses identify whether they can be reused.</li><li><strong>Uniform interface:</strong> consistent interaction through resource identification, representations, self-descriptive messages, and hypermedia controls.</li><li><strong>Layered system:</strong> interactions may pass through intermediaries such as gateways.</li><li><strong>Code on demand:</strong> servers may send executable code. This is optional.</li></ul>`, code:`GET /orders/42 HTTP/1.1
Authorization: Bearer <token>
Accept: application/json

// The request supplies its authentication context.
// The server can still store order 42 in a database.`, answer:'The six constraints are client–server, statelessness, cacheability, uniform interface, layered system, and optional code on demand.', nuance:'Statelessness does not prohibit databases or stored resource state. It concerns reliance on server-held client session context.', question:'Can a stateless API store orders? Which REST constraint is optional?', solution:'Yes, it may store resource state. Code on demand is the optional constraint.', source:'https://ics.uci.edu/~fielding/pubs/dissertation/rest_arch_style.htm'},
{ id:6, group:'REST & HTTP', title:'PUT vs PATCH', summary:'Replace target state or apply modification instructions.', body:`<p><strong>PUT</strong> requests creation or replacement of the target resource state using a representation. <strong>PATCH</strong> supplies modification instructions whose semantics depend on the patch document format.</p><p>PUT is idempotent by definition. PATCH is not necessarily idempotent, but can be: setting a city to the same value repeatedly can have the same effect; appending an item repeatedly may not.</p><p>Idempotency means the same intended server effect when repeated. Responses and logs need not be identical.</p>`, code:`PUT /profiles/42
Content-Type: application/json

{ "name": "Henrique", "city": "São Paulo" }

PATCH /profiles/42
Content-Type: application/json-patch+json

[
  { "op": "replace", "path": "/city", "value": "Curitiba" }
]`, answer:'PUT creates or replaces target state and is idempotent. PATCH applies modifications and may or may not be idempotent, depending on the operations.', nuance:'PATCH is not simply PUT with fewer fields. Do not assume every PATCH is non-idempotent or that idempotency requires identical responses.', question:'Is a PATCH that always sets city to Curitiba necessarily non-idempotent?', solution:'No. Setting the same value can be idempotent. Compare it with appending another item on every call.', source:'https://www.rfc-editor.org/rfc/rfc5789.html'},
{ id:7, group:'REST & HTTP', title:'401 vs 403', summary:'Distinguish valid authentication from permission to act.', body:`<p>In typical authenticated APIs, <strong>401</strong> means credentials are missing, invalid, or expired. The response includes a WWW-Authenticate challenge.</p><p><strong>403</strong> means the server understands the request but refuses it. An authenticated user lacking permission is the common API example, though authentication is not a universal prerequisite for 403.</p>`, code:`// Missing or expired bearer token:
HTTP/1.1 401 Unauthorized
WWW-Authenticate: Bearer

// Valid token, missing required permission:
HTTP/1.1 403 Forbidden`, answer:'401 indicates the request lacks valid authentication credentials. 403 indicates refused access, commonly because an authenticated user lacks permission.', nuance:'Despite its name, 401 Unauthorized is primarily about authentication. 403 is broader refusal, commonly authorization.', question:'An expired token requests an admin endpoint. Which status normally comes first?', solution:'401, because authentication fails before checking the permissions of a valid identity.', source:'https://www.rfc-editor.org/rfc/rfc9110.html'},
{ id:8, group:'REST & HTTP', title:'Pagination strategies', summary:'Balance simple page jumps with efficient continuation.', body:`<ul><li><strong>Offset/limit:</strong> simple and supports jumps, but deep offsets can be expensive and concurrent changes shift positions.</li><li><strong>Page number:</strong> familiar to users, generally backed by offset with the same limitations.</li><li><strong>Keyset/seek:</strong> continue after ordered values using suitable indexes; efficient, but arbitrary jumps are difficult.</li><li><strong>Cursor:</strong> an API continuation token that hides retrieval details; often encodes a keyset position.</li></ul><p>Use deterministic ordering, a unique tie-breaker, and a capped page size. Consider updates to sort keys and whether snapshot consistency is required.</p>`, code:`SELECT TOP (@PageSize) *
FROM Orders
WHERE CreatedAt > @LastCreatedAt
   OR (CreatedAt = @LastCreatedAt AND Id > @LastId)
ORDER BY CreatedAt, Id;

-- API: GET /orders?cursor=<opaque-token>&limit=20`, answer:'Offset is simple and supports page jumps. Keyset is often better for large sequential listings. A cursor is an API continuation mechanism, often backed by keyset queries.', nuance:'Cursor and keyset are not synonyms. Pagination alone does not guarantee a stable snapshot.', question:'Why include Id after CreatedAt in the ordering? Does a cursor guarantee snapshot consistency?', solution:'Id provides a unique tie-breaker for equal timestamps. A cursor alone does not guarantee snapshot consistency.'},
{ id:9, group:'REST & HTTP', title:'Richardson Maturity Model', summary:'Resources, HTTP semantics, then hypermedia controls.', body:`<ul><li><strong>Level 0:</strong> HTTP is a transport, often one endpoint with operations in the body.</li><li><strong>Level 1:</strong> individual resource URLs.</li><li><strong>Level 2:</strong> meaningful HTTP methods and status codes.</li><li><strong>Level 3:</strong> hypermedia controls expose available next actions.</li></ul><p>An unpaid order might include a link describing how to pay. The client discovers possible transitions from the representation.</p>`, code:`{
  "id": 42,
  "status": "unpaid",
  "links": [
    { "rel": "payment", "href": "/orders/42/payment" }
  ]
}`, answer:'The levels are 0: HTTP transport, 1: resources, 2: HTTP semantics, and 3: hypermedia controls.', nuance:'This describes specific API characteristics; it is not an overall score of security, quality, or maintainability.', question:'An API uses resource URLs and appropriate verbs, but no hypermedia controls. What level?', solution:'Level 2. Level 3 adds hypermedia controls for discovering available transitions.', source:'https://martinfowler.com/articles/richardsonMaturityModel.html'},
{ id:10, group:'REST & HTTP', title:'Why API versioning matters', summary:'Evolve contracts while clients migrate safely.', body:`<p>Versioning lets multiple contracts coexist during migration. Changing a numeric price into an object can break clients expecting a number.</p><p>A strategy needs a definition of breaking changes, migration documentation, a support and retirement policy, and usage visibility. Adding an optional property is often compatible, but depends on the contract and consumers.</p>`, code:`// Existing contract
{ "price": 25.00 }

// Breaking shape change
{ "price": { "amount": 25.00, "currency": "BRL" } }`, answer:'API versioning manages contract evolution so breaking changes do not immediately break existing clients. It enables controlled migration and requires a lifecycle policy.', nuance:'Versioning is a contract decision, not something required for every deployment. Backward compatibility depends on actual consumers.', question:'Does every backend release need a new API version?', solution:'No. Version the externally observable contract when needed; internal changes and compatible changes usually do not require a new version.', source:'https://github.com/dotnet/aspnet-api-versioning/wiki'},
{ id:11, group:'REST & HTTP', title:'Four versioning approaches', summary:'Select versions through paths, queries, headers, or media types.', body:`<ul><li><strong>URL path:</strong> /api/v2/orders — visible and easy to route, changes resource URLs.</li><li><strong>Query:</strong> /api/orders?api-version=2 — easy to try; configure gateways and caches correctly.</li><li><strong>Custom header:</strong> Api-Version: 2 — stable URLs, less visible selection.</li><li><strong>Media type:</strong> version in Accept, or a versioned request Content-Type — associates the contract with representations, adds negotiation complexity.</li></ul><p>Accept describes desired response representations. Content-Type describes what is being sent. If responses vary by a request header, configure caching accordingly, often with Vary.</p>`, code:`GET /api/orders
Accept: application/vnd.example.orders.v2+json

// Another media type design:
Accept: application/json;v=2

// Custom header design:
Api-Version: 2`, answer:'API versions can be selected in URL paths, query strings, custom headers, or media types. The choice affects discoverability, routing, caching, and client complexity.', nuance:'Accept and Content-Type are not interchangeable. Header-based versioning needs header-aware cache configuration.', question:'Which header requests a response representation? Which describes the body being sent?', solution:'Accept requests response representations; Content-Type describes the representation being sent.', source:'https://github.com/dotnet/aspnet-api-versioning/wiki/API-Version-Reader'},
{ id:12, group:'Validation & mapping', title:'DataAnnotations validation', summary:'Describe simple model rules with attributes.', body:`<p>Attributes such as Required, StringLength, and Range describe validation rules. MVC binding creates a model, then validation records failures in ModelState. With ApiController, invalid model state normally returns 400 before the action.</p><p>Constructing an object with new does not execute validation automatically. These rules do not replace domain invariants or database constraints.</p><p><strong>Version note:</strong> ASP.NET Core 10 introduced built-in Minimal API validation enabled with AddValidation(). Earlier versions and different endpoint styles need appropriate integration.</p>`, code:`public sealed class CreateProductRequest
{
    [Required, StringLength(100)]
    public string Name { get; init; } = "";

    [Range(1, 100_000)]
    public decimal Price { get; init; }
}

// ASP.NET Core 10 Minimal API validation registration:
builder.Services.AddValidation();`, answer:'DataAnnotations describes rules through attributes. ASP.NET Core can execute them during model validation; ApiController normally returns 400 automatically when model state is invalid.', nuance:'Attributes are metadata. They do not run simply because you create an object.', question:'Will new CreateProductRequest { Price = -1 } automatically throw a validation exception?', solution:'No. A validation mechanism must execute the attributes. Object construction alone does not do so.', source:'https://learn.microsoft.com/en-us/aspnet/core/release-notes/aspnetcore-10.0?view=aspnetcore-10.0'},
{ id:13, group:'Validation & mapping', title:'FluentValidation', summary:'Move complex, reusable rules into dedicated validators.', body:`<p>FluentValidation defines rules in separate validator classes. It helps with conditional rules, multiple properties, reuse, and asynchronous checks. The costs are another dependency and integration work; simple rules may not need it.</p><p>Explicit ValidateAsync makes async execution clear. Older automatic MVC pipeline integration is synchronous and unsuitable for async rules.</p><p>A uniqueness check can improve feedback, but concurrent requests can both pass. Keep the database uniqueness constraint.</p>`, code:`public sealed class CreateProductValidator
    : AbstractValidator<CreateProductRequest>
{
    public CreateProductValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Price).GreaterThan(0);
    }
}

var result = await validator.ValidateAsync(request, ct);`, answer:'FluentValidation separates rules from models and supports expressive, reusable, conditional, and asynchronous validation. I use it when rules become complex; attributes may suffice for simple input.', nuance:'An async uniqueness validator cannot prevent a race at insert time. The database must enforce uniqueness.', question:'Can an async email-exists validator replace a unique database index?', solution:'No. Two requests can pass the check simultaneously; enforce uniqueness in the database.', source:'https://docs.fluentvalidation.net/en/latest/aspnet.html'},
{ id:14, group:'Validation & mapping', title:'Manual mapping', summary:'Make data transformations explicit and reviewable.', body:`<p>Mapping transforms one representation into another, such as an entity into a response DTO.</p><p><strong>Advantages:</strong> explicit behavior, straightforward debugging, compiler checks for member references and types, predictable execution, and precise control of exposed fields.</p><p><strong>Disadvantages:</strong> repetitive code, duplicated mappings, extra work for nested models, and forgotten fields when models change.</p><p>Separate request and response DTOs help control what clients can supply and what the server exposes.</p>`, code:`public static ProductResponse ToResponse(Product entity)
{
    return new ProductResponse(
        entity.Id,
        entity.Name,
        entity.Price);
}`, answer:'Manual mapping is explicit, easy to debug, and predictable, but repetitive and maintenance-sensitive. Compiler checks catch invalid references, but do not guarantee every required field is mapped.', nuance:'A newly added optional field may be silently omitted even when the mapper compiles.', question:'A new optional DTO field is added. Does successful compilation prove the mapping is complete?', solution:'No. It proves referenced members and types are valid, not that every intended property is mapped.'},
{ id:15, group:'Runtime & performance', title:'Reflection and caching', summary:'Separate member discovery from dynamic invocation.', body:`<p>Reflection accesses type information at runtime. Costs include finding members and dynamically invoking them. Runtime checks, boxing, argument handling, and fewer optimization opportunities can matter in hot paths.</p><p>Cache PropertyInfo or MethodInfo to avoid repeated discovery. Reflective GetValue or Invoke still has access/invocation overhead. A cached typed delegate can reduce that overhead further.</p><p>For many types, use a cache keyed by all relevant lookup details. Consider collectible types if assemblies must unload. Benchmark the actual workload rather than claiming a universal slowdown.</p>`, code:`private static readonly PropertyInfo NameProperty =
    typeof(Product).GetProperty(nameof(Product.Name))!;

// Discovery is cached; access remains reflective.
var name = NameProperty.GetValue(product);

private static readonly Func<Product, string> GetName =
    typeof(Product).GetProperty(nameof(Product.Name))!
        .GetMethod!.CreateDelegate<Func<Product, string>>();`, answer:'Reflection involves metadata discovery and dynamic invocation. Cache metadata to remove repeated lookup, then consider typed delegates or source generation for frequently executed paths.', nuance:'Caching a member does not make its reflective invocation identical in cost to direct access.', question:'What cost remains after you cache PropertyInfo?', solution:'GetValue is still reflective access. A cached typed delegate can remove more repeated invocation overhead.', source:'https://learn.microsoft.com/en-us/dotnet/api/system.reflection.methodinfo.createdelegate'},
{ id:16, group:'Runtime & performance', title:'Span<T> vs Memory<T>', summary:'Views over buffers, with different lifetime restrictions.', body:`<p>Both provide views over contiguous memory and slicing without copying elements. Span is a ref struct that cannot escape to the managed heap. Memory is an ordinary struct and can be stored in fields or retained across await.</p><p>Use Span for immediate synchronous processing and Memory for buffers passed through asynchronous I/O. The backing storage may be managed or unmanaged; a span over an array does not move the array onto the stack.</p><p>Neither wrapper inherently owns the buffer or makes concurrent access safe. C# 13 permits restricted span usage within async methods, but a span cannot survive an await boundary.</p>`, code:`int[] values = [10, 20, 30, 40];
Span<int> middle = values.AsSpan(1, 2);
middle[0] = 99; // values[1] is now 99

Memory<byte> buffer = new byte[4096];
int read = await stream.ReadAsync(buffer, ct);`, answer:'Span is a restricted, stack-confined view suited to synchronous processing. Memory can be stored on the heap and retained across asynchronous operations. Both slice buffers without copying contents.', nuance:'Stack confinement describes the span value, not necessarily the memory it references. Modern async restrictions are more nuanced than never using spans in async methods.', question:'Does an array-backed span move data to the stack? Which wrapper can survive await?', solution:'No. It views the existing array. Memory can be retained across await; Span cannot.', source:'https://learn.microsoft.com/en-us/dotnet/standard/memory-and-spans/memory-t-usage-guidelines'},
{ id:17, group:'Runtime & performance', title:'System.Text.Json vs Newtonsoft.Json', summary:'Choose based on contract behavior and required features.', body:`<p>System.Text.Json is built into modern .NET and is the ASP.NET Core default. Its priorities include performance, security, and standards compliance. Newtonsoft.Json offers broad, mature flexibility and may underpin existing contracts.</p><p>System.Text.Json has JsonDocument and JsonNode; Newtonsoft has JToken and JObject. Migration needs checks for converters, naming, null handling, reference handling, and polymorphism. Both can handle polymorphism, but behavior and configuration differ.</p><p>System.Text.Json source generation reduces runtime metadata discovery and supports trimming and Native AOT scenarios.</p>`, code:`string json = JsonSerializer.Serialize(product);
Product? restored = JsonSerializer.Deserialize<Product>(json);

[JsonSerializable(typeof(Product))]
internal partial class AppJsonContext : JsonSerializerContext { }

string generated = JsonSerializer.Serialize(
    product, AppJsonContext.Default.Product);`, answer:'System.Text.Json is built in and integrated with ASP.NET Core, with performance-oriented design and source generation. Newtonsoft remains useful for existing contracts and specific features. Migration requires behavioral checks.', nuance:'Neither Newtonsoft is always slow nor System.Text.Json has complete feature parity is a safe generalization.', question:'Why can swapping serializers break an API even when the C# models stay the same?', solution:'Their defaults and features differ, including naming, converters, nulls, reference handling, and polymorphism.', source:'https://learn.microsoft.com/en-us/dotnet/standard/serialization/system-text-json/migrate-from-newtonsoft'},
{ id:18, group:'Runtime & performance', title:'Native AOT', summary:'Compile to native code at publish time.', body:`<p>Native AOT compiles IL into native code when publishing instead of using a runtime JIT compiler. Benefits include faster startup and often lower memory usage. No separately installed .NET runtime is needed.</p><p>Trade-offs include longer builds, OS/architecture-specific output, restricted dynamic code generation, and dependency compatibility with AOT and trimming. Reflection requires available, analyzable metadata; it is not entirely forbidden.</p><p>Native AOT still uses runtime services including garbage collection. It does not guarantee better peak throughput than JIT: measure the workload.</p>`, code:`<!-- In the project file -->
<PropertyGroup>
  <PublishAot>true</PublishAot>
</PropertyGroup>

# Example target-specific publish
 dotnet publish -c Release -r linux-x64`, answer:'Native AOT compiles .NET to native code at publish time. It improves startup and often memory usage, but limits dynamic behavior and needs compatible dependencies. Garbage collection remains.', nuance:'No separately installed runtime does not mean no runtime services. Review AOT warnings and test the published output.', question:'Does AOT remove GC or guarantee higher steady-state throughput?', solution:'No to both. GC remains, and steady-state performance must be measured.', source:'https://learn.microsoft.com/en-us/dotnet/core/deploying/native-aot/'},
{ id:19, group:'Concurrency & C#', title:'Mutex, Semaphore, SemaphoreSlim', summary:'Exclusive ownership or a shared permit count.', body:`<ul><li><strong>Mutex:</strong> exclusive, thread-owned; the acquiring thread must release it. Named mutexes can coordinate processes.</li><li><strong>Semaphore:</strong> a permit count without thread ownership; named cross-process support is platform-dependent, including Windows support.</li><li><strong>SemaphoreSlim:</strong> lightweight and in-process, without thread ownership; supports WaitAsync.</li></ul><p>A shared SemaphoreSlim fits asynchronous BFF concurrency limits. All callers must use the relevant shared instance. Each process or application replica has its own gate.</p>`, code:`private readonly SemaphoreSlim _gate = new(10, 10);

public async Task CallDependencyAsync(CancellationToken ct)
{
    await _gate.WaitAsync(ct);
    try
    {
        await SendRequestAsync(ct);
    }
    finally
    {
        _gate.Release();
    }
}`, answer:'Mutex provides exclusive thread ownership and can coordinate processes. Semaphore manages permits. SemaphoreSlim is a lightweight in-process option with async waiting, useful for asynchronous concurrency limits.', nuance:'WaitAsync is outside try: if acquisition is cancelled, no permit should be released. Ten replicas each with ten permits do not impose a global limit of ten.', question:'Why is WaitAsync before try? Is a limit of ten shared across replicas?', solution:'If acquisition fails, there is no permit to release. No: an in-process semaphore limits only its own process.', source:'https://learn.microsoft.com/en-us/dotnet/standard/threading/overview-of-synchronization-primitives'},
{ id:20, group:'Concurrency & C#', title:'Interlocked and atomicity', summary:'Protect single supported operations, not entire workflows.', body:`<p>Incrementing with ++ is a read-modify-write sequence. Concurrent threads can read the same old value and lose an update.</p><p>Interlocked provides atomic Increment, Add, Exchange, and CompareExchange operations, with memory-ordering guarantees for synchronization. CompareExchange conditionally updates and returns the original value.</p><p>The guarantee applies to the individual operation. Two atomic balance updates do not make an atomic transfer.</p>`, code:`Interlocked.Increment(ref _requests);

// Only the caller observing previous value zero enters.
if (Interlocked.CompareExchange(ref _started, 1, 0) == 0)
{
    Start();
}`, answer:'Interlocked supplies atomic operations with memory-ordering guarantees. It prevents races for those operations, but does not protect an entire multi-step business invariant automatically.', nuance:'The CompareExchange example guards entry into Start, not successful completion. More state is needed if failure and retries matter.', question:'If debit and credit each use Interlocked, is the whole transfer atomic?', solution:'No. Other operations may observe an intermediate state. A broader synchronization or transaction mechanism is needed.', source:'https://learn.microsoft.com/en-us/dotnet/api/system.threading.interlocked?view=net-10.0'},
{ id:21, group:'Concurrency & C#', title:'Deadlocks: detect and prevent', summary:'Find circular waits and remove their conditions.', body:`<p>A deadlock occurs when operations cannot progress because their waits cannot be satisfied. A holds X and waits for Y, while B holds Y and waits for X.</p><p>Investigate resource ownership and waiting relationships through debugger thread/task views, process dumps, dotnet-dump, and synchronization logs.</p><p>Prevent cycles with consistent lock ordering, short critical sections, avoiding unknown callbacks under locks, reliable release, and avoiding Result/Wait on async work. Timeouts and cancellation offer escape paths, not proof of a sound design.</p><p>ASP.NET Core blocking often causes thread-pool starvation rather than the classic UI synchronization-context deadlock. Async code can still have circular waits.</p>`, code:`// Both operations should acquire in the same order.
lock (_firstLock)
{
    lock (_secondLock)
    {
        UpdateSharedState();
    }
}

// Prefer awaiting asynchronous work:
await LoadAsync(); // Avoid LoadAsync().Result`, answer:'A deadlock is a cycle of waits preventing progress. I inspect stacks, dumps, ownership, and waits; prevent it through consistent lock ordering, short critical sections, reliable release, and async execution.', nuance:'Async does not automatically prevent deadlock. Distinguish circular waits from thread-pool starvation.', question:'Two async operations await each other. Are they safe because neither blocks a thread?', solution:'No. A circular dependency can deadlock even without blocking operating-system threads.', source:'https://learn.microsoft.com/en-us/dotnet/standard/threading/managed-threading-best-practices'},
{ id:22, group:'Concurrency & C#', title:'Pattern matching evolution', summary:'Express decisions using types, values, and structure.', body:`<p>Pattern matching tests a value and can extract information. Major milestones:</p><ul><li><strong>C# 7:</strong> declaration/type and constant patterns, richer switch.</li><li><strong>C# 8:</strong> switch expressions, property, positional, and tuple patterns.</li><li><strong>C# 9:</strong> relational patterns and logical and/or/not.</li><li><strong>C# 10:</strong> extended property patterns.</li><li><strong>C# 11:</strong> list patterns.</li></ul><p>Property patterns reject null. Prefer matching when the decision depends on the structure or contents of data.</p>`, code:`static string Classify(int statusCode) => statusCode switch
{
    >= 200 and < 300 => "Success",
    401 or 403      => "Access denied",
    >= 500          => "Server error",
    _               => "Other"
};

if (product is { Price: > 100 }) { /* non-null */ }
if (numbers is [1, 2, ..]) { /* starts with 1, 2 */ }`, answer:'Pattern matching checks types, values, and structure. It grew from type and constant patterns into switch expressions, property and positional patterns, logical and relational patterns, and list patterns.', nuance:'Pattern matching is more than a shorter switch. A property pattern also establishes that the matched value is non-null.', question:'Does product is { Price: > 100 } match a null product? What does [1, 2, ..] require?', solution:'Null does not match. The list pattern requires the sequence to start with 1 and 2, followed by zero or more elements.', source:'https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/operators/patterns'},
{ id:23, group:'Concurrency & C#', title:'Delegates', summary:'Pass callable behavior as a type-safe value.', body:`<p>A delegate is a type-safe reference to one or more methods with a compatible signature. It lets you pass behavior instead of only passing data.</p><ul><li><strong>Action&lt;T&gt;:</strong> takes T and returns nothing.</li><li><strong>Func&lt;T, TResult&gt;:</strong> takes T and returns TResult.</li><li><strong>Predicate&lt;T&gt;:</strong> takes T and returns bool.</li></ul><p>Callbacks, strategies, and LINQ predicates/selectors use delegates. A lambda is an expression that can be converted into a compatible delegate; the terms are not identical.</p>`, code:`public delegate decimal PriceRule(decimal price);

static decimal ApplyDiscount(decimal price) => price * 0.9m;

PriceRule rule = ApplyDiscount;
decimal result = rule(100m); // 90

Func<decimal, decimal> discount = price => price * 0.9m;
Action<string> log = text => Console.WriteLine(text);`, answer:'A delegate is a type-safe callable reference that lets us pass behavior as a value. It is useful for callbacks, strategies, and LINQ operations.', nuance:'A lambda and a delegate are related concepts, not interchangeable names. Delegates can also be multicast.', question:'Which generic delegate fits a function taking decimal and returning decimal?', solution:'Func<decimal, decimal>. A named custom delegate with that signature would also work.', source:'https://learn.microsoft.com/en-us/dotnet/csharp/programming-guide/delegates/'},
{ id:24, group:'Concurrency & C#', title:'Delegates vs events', summary:'Keep notification control with the publisher.', body:`<p>A delegate represents callable behavior. An event exposes a controlled subscription mechanism using a delegate type. Outside the declaring type, consumers normally subscribe and unsubscribe; they cannot invoke the event or replace the subscriber list.</p><p>An accessible delegate field, by contrast, allows assignment and invocation. Events protect the publisher's control of notification.</p><p>Ordinary event handlers run synchronously unless asynchronous behavior is deliberately introduced. Long-lived publishers can retain subscribers through subscriptions.</p>`, code:`public sealed class OrderService
{
    public event EventHandler? OrderPlaced;

    public void PlaceOrder()
    {
        // Save the order...
        OrderPlaced?.Invoke(this, EventArgs.Empty);
    }
}

service.OrderPlaced += (_, _) => Console.WriteLine("Placed");
service.PlaceOrder();`, answer:'A delegate represents callable behavior. An event uses a delegate type but restricts external consumers to subscribing and unsubscribing, so the publisher controls notification.', nuance:'An in-process C# event is not a durable message bus. Handlers are normally synchronous, and subscriptions can retain objects.', question:'Can an external subscriber invoke OrderPlaced or replace all its subscribers?', solution:'No. Outside the declaring type it can normally only add or remove its own handlers.', source:'https://learn.microsoft.com/en-us/dotnet/csharp/programming-guide/events/'}
];
const sessions = [
{title:'The request lifecycle', subtitle:'ASP.NET Core, validation & mapping', ids:[1,2,3,4,12,13,14], tasks:['Read the seven topics and explain each aloud.','Build a product endpoint with a request DTO.','Add validation and map to a response DTO manually.','Reject a maintenance path in middleware without calling next.','Explain which filter can inspect bound action arguments.']},
{title:'Design an orders API', subtitle:'REST, HTTP & contract evolution', ids:[5,6,7,8,9,10,11], tasks:['Explain all six REST constraints from memory.','Design PUT and PATCH examples and discuss idempotency.','Choose responses for expired credentials and insufficient permissions.','Design keyset pagination with a unique tie-breaker.','Choose a versioning approach and write a retirement policy.']},
{title:'Understand the runtime', subtitle:'Reflection, memory, JSON & AOT', ids:[15,16,17,18], tasks:['Slice a buffer and verify changes affect the original.','Compare direct access, cached reflection, and a typed delegate.','Explain Memory lifetime during asynchronous I/O.','List serializer migration checks for an existing API.','Assess AOT compatibility and test the published output.']},
{title:'Coordinate concurrent work', subtitle:'Synchronization & expressive C#', ids:[19,20,21,22,23,24], tasks:['Add one shared concurrency gate and measure peak active calls.','Verify cancelled acquisition does not release a permit.','Verify exceptions after acquisition still release the permit.','Use Interlocked and verify the final counter value.','Create a pattern-matching decision and an event subscription.','Explain a deadlock cycle and how to prevent it.']}
];
