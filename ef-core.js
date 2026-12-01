// IDs 25–44 are additive: existing topic progress and session keys stay valid.
const efTopics = [
{title:'Code-first vs database-first', prompt:'Explain the code-first vs database-first approaches.', summary:'Choose where the schema model is designed and maintained.', body:`<p>With <strong>code-first</strong>, you design entity classes and configuration, then create migrations describing changes from the previous model. Review and apply those migrations to evolve the database.</p><p>With <strong>database-first</strong>, the database schema is the starting point. Reverse engineering scaffolds entity classes and a DbContext from an existing database. This fits established schemas owned by a DBA or shared by other applications.</p><p>Both approaches ultimately use an EF model. Neither requires an empty database. Decide who owns schema evolution: do not alternate migrations and manual schema edits without a coordinated process. Re-scaffolding can overwrite generated files; keep customizations in partial classes or separate configuration.</p>`,code:`// Code-first: generate and apply a reviewed change.
dotnet ef migrations add AddOrders
// Inspect the migration before applying.
dotnet ef database update

// Database-first: connection comes from configuration.
dotnet ef dbcontext scaffold \
  "Name=ConnectionStrings:AppDb" \
  Microsoft.EntityFrameworkCore.SqlServer \
  --context AppDbContext --output-dir Models --no-onconfiguring`,answer:'Code-first starts with entity classes and configuration and usually evolves the schema with migrations. Database-first reverse engineers an existing schema into a DbContext and entities. I choose based on schema ownership and the existing system.',nuance:'EF Core database-first uses scaffolding, not an EDMX designer. Scaffolding does not capture every database feature or encode every application rule.',question:'A DBA owns an established schema shared by several apps. Which starting approach fits, and where should custom generated-code changes go?',solution:'Database-first scaffolding fits. Keep customizations outside regenerated files, for example in partial classes and OnModelCreatingPartial.',source:'https://learn.microsoft.com/en-us/ef/core/managing-schemas/scaffolding/'},
{title:'Scalar vs navigation properties',prompt:'What is a navigation property and how does it differ from a standard property?',summary:'Distinguish stored values from object relationships.',body:`<p>A mapped <strong>scalar property</strong> holds a value such as Id, Total, or CustomerId and commonly maps to a column. A <strong>navigation property</strong> points to a related entity or collection of entities.</p><p>CustomerId is a foreign-key value. Customer is a reference navigation. Customer.Orders is a collection navigation. Foreign keys represent the relational link; navigations let you traverse it in C#.</p><p>Navigation access does not always issue SQL. Related data may already be loaded, populated by relationship fixup, or unloaded. Additional queries on access require configured lazy loading.</p>`,code:`public class Order
{
    public int Id { get; set; }          // Scalar key
    public decimal Total { get; set; }   // Scalar value
    public int CustomerId { get; set; }  // Scalar foreign key
    public Customer Customer { get; set; } = null!; // Navigation
}

public class Customer
{
    public int Id { get; set; }
    public ICollection<Order> Orders { get; } = new List<Order>();
}`,answer:'A scalar property holds a mapped value, while a navigation references related entities. CustomerId is a foreign key; Customer is a navigation. Navigations do not automatically mean lazy loading.',nuance:'A CLR property can also be ignored or represent other mapped structures. Not every ordinary property is necessarily a database column.',question:'Does reading order.Customer always query the database? Is CustomerId a navigation?',solution:'No: it may already be loaded or remain unloaded, unless lazy loading is configured. CustomerId is a scalar foreign-key property.',source:'https://learn.microsoft.com/en-us/ef/core/modeling/relationships/navigations'},
{title:'One-to-many relationships',prompt:'How do you define a one-to-many relationship between two classes?',summary:'Put the foreign key on the dependent entity.',body:`<p>One Customer can have many Orders. Customer is the <strong>principal</strong>; Order is the <strong>dependent</strong> and stores CustomerId. Define a collection navigation on the one side and a reference navigation on the many side.</p><p>Conventions can discover common names. Fluent configuration makes the pairing and foreign key explicit. A non-nullable foreign key creates a required relationship; a nullable foreign key can represent an optional one.</p><p>Required means every dependent references a principal. It does not require a customer to have at least one order. Choose deletion behavior deliberately.</p>`,code:`// Using the Customer and Order classes from the previous topic:
modelBuilder.Entity<Order>()
    .HasOne(o => o.Customer)
    .WithMany(c => c.Orders)
    .HasForeignKey(o => o.CustomerId)
    .IsRequired()
    .OnDelete(DeleteBehavior.Restrict);

// Optional alternative on Order:
// public int? CustomerId { get; set; }
// public Customer? Customer { get; set; }`,answer:'Define a collection on the principal, a reference and foreign key on the dependent, then configure HasOne, WithMany, and HasForeignKey. Foreign-key nullability determines whether the relationship is optional or required.',nuance:'Configure the relationship once from either end. Required one-to-many does not enforce at least one dependent.',question:'Where does CustomerId live, and does a required relationship force every customer to have an order?',solution:'CustomerId lives on Order, the dependent. No: required constrains each order to reference a customer, not the reverse.',source:'https://learn.microsoft.com/en-us/ef/core/modeling/relationships/one-to-many'},
{title:'Many-to-many relationships',prompt:'How do you define a many-to-many relationship between two classes?',summary:'Use a join table, even when navigations hide it.',body:`<p>A Student can join many Courses, and a Course can contain many Students. The database needs a join table with foreign keys to both entities.</p><p>EF Core 5+ supports <strong>skip navigations</strong>: collection properties on both entities with HasMany/WithMany, without declaring a CLR join type.</p><p>If the relationship itself has data, such as EnrolledAt or Grade, model an explicit Enrollment entity. It is then two one-to-many relationships. Use a composite key or an appropriate uniqueness constraint to prevent duplicate pairings.</p>`,code:`// Skip navigations; Students and Courses have collection properties.
modelBuilder.Entity<Student>()
    .HasMany(s => s.Courses)
    .WithMany(c => c.Students);

// Alternative with payload: Enrollment has StudentId, CourseId,
// Student, Course, and EnrolledAt. Student/Course expose Enrollments.
modelBuilder.Entity<Enrollment>()
    .HasKey(e => new { e.StudentId, e.CourseId });
modelBuilder.Entity<Enrollment>()
    .HasOne(e => e.Student).WithMany(s => s.Enrollments)
    .HasForeignKey(e => e.StudentId);
modelBuilder.Entity<Enrollment>()
    .HasOne(e => e.Course).WithMany(c => c.Enrollments)
    .HasForeignKey(e => e.CourseId);`,answer:'Many-to-many uses a join table. Skip navigations let EF manage it implicitly, while an explicit join entity is useful when the relationship has payload or its own behavior.',nuance:'The two code sections are alternatives with different class shapes. Skip navigations hide the join entity in C#, not the join table in the database.',question:'Where should a course enrollment date live? Can skip navigations eliminate the database join table?',solution:'Put the date on an explicit Enrollment join entity. No: the relational join table is still needed.',source:'https://learn.microsoft.com/en-us/ef/core/modeling/relationships/many-to-many'},
{title:'FirstOrDefault vs SingleOrDefault',prompt:'What is the difference between FirstOrDefault and SingleOrDefault?',summary:'Choose the first match or assert at most one match.',body:`<p><strong>FirstOrDefault</strong> returns the first match, or default when none exists. It accepts multiple matches. Apply OrderBy when first has business meaning.</p><p><strong>SingleOrDefault</strong> returns the only match, or default when none exists, and throws when more than one matches. It expresses an at-most-one expectation.</p><p>For reference-type entities, default is null. SQL Server commonly uses TOP(1) versus TOP(2) so duplicates can be detected; generated SQL is provider-dependent. SingleOrDefault detects unexpected duplicates but does not prevent them. Enforce true uniqueness in the database.</p>`,code:`var earliest = await db.Orders
    .OrderBy(o => o.CreatedAt).ThenBy(o => o.Id)
    .FirstOrDefaultAsync(ct);

var customer = await db.Customers
    .SingleOrDefaultAsync(c => c.Email == email, ct);

// Independent schema guarantee:
modelBuilder.Entity<Customer>()
    .HasIndex(c => c.Email).IsUnique();`,answer:'FirstOrDefault returns the first match or default and allows duplicates. SingleOrDefault expects zero or one and throws for multiple matches. Use ordering for meaningful first results and constraints for uniqueness.',nuance:'Neither method guarantees uniqueness for future writes. Without ordering, first is not a stable business selection.',question:'Two customers match an email. How do the methods differ, and how do you prevent the duplicate data?',solution:'FirstOrDefault returns a match; SingleOrDefault throws. Prevent duplicates with an appropriate unique database constraint.',source:'https://learn.microsoft.com/en-us/dotnet/api/system.linq.queryable.singleordefault?view=net-10.0'},
{title:'Eager, lazy, and explicit loading',prompt:'Explain the difference between eager loading, lazy loading, and explicit loading.',summary:'Control when related data is fetched.',body:`<p><strong>Eager loading</strong> requests related data with the original query, commonly using Include/ThenInclude. It may use one SQL query or split queries.</p><p><strong>Lazy loading</strong> fetches related data when a navigation is accessed, if configured through proxies or ILazyLoader. Proxies require suitable overridable navigations.</p><p><strong>Explicit loading</strong> deliberately loads a navigation later using Entry(...).Reference/Collection(...).LoadAsync.</p><p>Lazy access in a loop can cause N+1 queries: one for parents, then one per parent. Explicit loading in a loop can cause the same problem. For read-only API responses, projecting the required DTO often gives tighter control.</p>`,code:`// Eager
var order = await db.Orders.Include(o => o.Items)
    .SingleAsync(o => o.Id == id, ct);

// Explicit, using a tracked entity from this context
var customer = await db.Customers.FindAsync(new object[] { customerId }, ct);
if (customer is not null)
    await db.Entry(customer).Collection(c => c.Orders).LoadAsync(ct);

// Lazy: accessing order.Items can trigger a query ONLY when configured.`,answer:'Eager loading fetches related data as part of the requested query shape; lazy loading fetches on access when configured; explicit loading fetches it later on demand. I watch for N+1 queries and often project API DTOs.',nuance:'Include does not guarantee a single SQL command. Lazy loading is not enabled merely by declaring a navigation.',question:'A loop accesses Orders on 100 lazily loaded customers. What is the risk?',solution:'An N+1 pattern: the customer query plus potentially 100 additional order queries. Inspect SQL and consider eager loading or projection.',source:'https://learn.microsoft.com/en-us/ef/core/querying/related-data/'},
{title:'IEnumerable vs IQueryable',prompt:'Explain the difference between IEnumerable and IQueryable regarding database queries.',summary:'Know where query composition becomes in-process work.',body:`<p><strong>IQueryable</strong> carries an expression tree and provider. EF translates supported operations into SQL, commonly delaying execution until enumeration or a terminal operation.</p><p><strong>IEnumerable</strong> is an iteration abstraction. Subsequent Enumerable operators use .NET delegates, so filtering after switching to IEnumerable runs in the application.</p><p>AsEnumerable changes how later operators compose; it does not immediately execute or necessarily buffer. ToList materializes and buffers. Modern EF Core normally throws for an untranslatable predicate rather than silently loading the whole table; limited client evaluation remains possible in the final projection.</p>`,code:`// Filter and limit remain in the translated database query.
var rows = await db.Orders
    .Where(o => o.Total > 100)
    .OrderBy(o => o.Id).Take(20).ToListAsync(ct);

// AsEnumerable is deferred, but this Where runs locally.
IEnumerable<Order> local = db.Orders.AsEnumerable();
var filtered = local.Where(o => IsInteresting(o));
// Enumerating filtered can transfer all orders.`,answer:'IQueryable composes expression trees for provider translation. IEnumerable supports iteration, and subsequent LINQ-to-Objects operators run locally. Execution is often deferred in both; AsEnumerable does not itself materialize.',nuance:'IQueryable is not a guarantee that every expression translates or that all work is server-side. Inspect generated SQL and the materialization boundary.',question:'Does AsEnumerable immediately execute SQL? Where does a subsequent Where delegate run?',solution:'No, it remains deferred. The subsequent Enumerable.Where runs in the application when enumerated.',source:'https://learn.microsoft.com/en-us/ef/core/querying/client-eval'},
{title:'Global query filters',prompt:'What are global query filters and what is a common use case for them?',summary:'Apply default soft-delete or tenant predicates.',body:`<p>A global filter adds a default predicate to queries for an entity type. Common uses are hiding soft-deleted rows and restricting data to the current tenant.</p><p>Use context-instance tenant state set from trusted request context. IgnoreQueryFilters can disable filters, so these are not a complete authorization or database security boundary. Filters do not automatically validate inserts, tenant IDs, or writes on attached entities.</p><p>Before EF Core 10, combine conditions with one HasQueryFilter call; another unnamed call replaces the earlier filter. EF Core 10 adds named filters and selective disabling. Required navigations and filtered joins can unexpectedly remove parent rows; test generated SQL.</p>`,code:`// Combined form works before and after EF Core 10.
modelBuilder.Entity<Order>().HasQueryFilter(o =>
    !o.IsDeleted && o.TenantId == CurrentTenantId);

// EF Core 10 alternative:
modelBuilder.Entity<Order>()
    .HasQueryFilter("SoftDelete", o => !o.IsDeleted)
    .HasQueryFilter("Tenant", o => o.TenantId == CurrentTenantId);

var includingDeleted = await db.Orders
    .IgnoreQueryFilters(["SoftDelete"]).ToListAsync(ct); // EF 10`,answer:'Global query filters are model-level predicates applied automatically to entity queries, often for soft delete or tenant isolation. They reduce repetition, but can be bypassed and do not replace authorization or write validation.',nuance:'With pooling, tenant state must be assigned correctly for every context lease. Never let a previous request’s tenant state leak into another request.',question:'Does a tenant query filter stop an application from attaching and updating an entity with another tenant ID?',solution:'No. Filters govern query composition, not every write path. Enforce tenant ownership for writes and use appropriate security boundaries.',source:'https://learn.microsoft.com/en-us/ef/core/querying/filters'},
{title:'Manual transactions',prompt:'How do you configure transactions manually in EF Core?',summary:'Make several database steps succeed or fail together.',body:`<p>With a supporting provider, a SaveChanges call already uses a transaction when needed. Use an explicit transaction when multiple SaveChanges calls or immediate commands must be atomic together.</p><p>BeginTransactionAsync opens it, CommitAsync commits, and disposal rolls back if not committed. A database rollback does not rewind tracked entity state; discard or reconcile the context after failure.</p><p>If retries are enabled, an explicitly started transaction must run inside the execution strategy as a replayable unit. The sample creates a fresh context per attempt. Avoid non-replayable external effects inside it. Provider support and isolation level matter.</p>`,code:`await using var probe = await factory.CreateDbContextAsync(ct);
var strategy = probe.Database.CreateExecutionStrategy();
await strategy.ExecuteAsync(async () =>
{
    await using var db = await factory.CreateDbContextAsync(ct);
    await using var tx = await db.Database.BeginTransactionAsync(ct);
    db.Orders.Add(new Order { CustomerId = customerId });
    await db.SaveChangesAsync(ct);
    await db.Customers.Where(c => c.Id == customerId)
        .ExecuteUpdateAsync(s => s.SetProperty(c => c.LastOrderAt, now), ct);
    await tx.CommitAsync(ct);
});`,answer:'Use BeginTransactionAsync, execute the database operations, then CommitAsync; dispose an uncommitted transaction to roll back. One SaveChanges is normally transactional already. With retries, execute the whole transaction through the execution strategy.',nuance:'Transactions do not make HTTP calls atomic. Commit-result uncertainty can still require idempotency or verification even when retries are configured.',question:'Do two SaveChanges calls automatically share one transaction? What changes when retry execution strategies are enabled?',solution:'No. Use an explicit transaction spanning both. With retries, run the entire transaction in the execution strategy rather than starting it outside that strategy.',source:'https://learn.microsoft.com/en-us/ef/core/saving/transactions'},
{title:'Shadow properties',prompt:'What is a shadow property and how do you access its value in code?',summary:'Store mapped state without a corresponding CLR member.',body:`<p>A shadow property exists in the EF model but has no property on the entity class. Its tracked value is held by EF’s change tracker. Examples include hidden foreign keys and persistence-only audit columns.</p><p>Configure it by name with Property&lt;T&gt;. Read or set it through Entry(entity).Property&lt;T&gt;(...). Use EF.Property&lt;T&gt; within LINQ for server-side filtering or projection.</p><p>A no-tracking entity does not retain shadow state in a context tracker. Project a shadow value in the query if you need it after no-tracking materialization.</p>`,code:`modelBuilder.Entity<Order>().Property<DateTime>("CreatedAt");

// For an entity tracked by this context:
db.Entry(order).Property<DateTime>("CreatedAt").CurrentValue = now;
var createdAt = db.Entry(order)
    .Property<DateTime>("CreatedAt").CurrentValue;

var dates = await db.Orders.AsNoTracking()
    .Select(o => EF.Property<DateTime>(o, "CreatedAt"))
    .ToListAsync(ct);`,answer:'A shadow property is mapped in EF without a CLR property on the entity. Access tracked values through Entry.Property, and use EF.Property in translated queries. No-tracking entities do not retain shadow values as entity state.',nuance:'EF.Property is a query expression helper; it is not a general-purpose reflection getter for arbitrary in-memory objects.',question:'Can you read a shadow audit field from a detached no-tracking entity as if it were a CLR property?',solution:'No. Project the value in the query, or access it while the entity is tracked and the shadow value is available.',source:'https://learn.microsoft.com/en-us/ef/core/modeling/shadow-properties'},
{title:'Raw SQL into a custom DTO',prompt:'How can you execute a raw SQL query that returns a custom DTO instead of an entity?',summary:'Use EF Core 8+ SqlQuery for unmapped result types.',body:`<p>In EF Core 8+, Database.SqlQuery&lt;TDto&gt; can materialize a mappable CLR result type without registering it as an entity. Select columns matching the result shape; use aliases where names differ.</p><p>The interpolated SqlQuery overload parameterizes values. Do not concatenate user input or prebuild an interpolated string and pass it into a raw API. Identifiers such as table names cannot be ordinary SQL parameters.</p><p>For earlier EF versions, configure a keyless result type with HasNoKey and query via FromSql/FromSqlInterpolated as supported, or use ADO.NET/Dapper. Unmapped DTO results are not tracked entities.</p>`,code:`public sealed class OrderSummary
{
    public int Id { get; set; }
    public decimal Total { get; set; }
}

// EF Core 8+, relational provider; values are parameterized.
var summaries = await db.Database.SqlQuery<OrderSummary>($"""
    SELECT Id, Total FROM Orders
    WHERE CustomerId = {customerId}
    """).ToListAsync(ct);`,answer:'With EF Core 8 or later, use Database.SqlQuery<TDto> for an unmapped result type and parameterized interpolation. Earlier versions can use a configured keyless type or lower-level data access.',nuance:'An unmapped SQL result does not automatically inherit entity tenant or soft-delete query filters. Include required restrictions in the SQL.',question:'Does SqlQuery<OrderSummary> require a DbSet<OrderSummary>, and how should customerId be passed?',solution:'No DbSet is needed in EF Core 8+. Pass the value through the interpolated SqlQuery overload so it becomes a parameter.',source:'https://learn.microsoft.com/en-us/ef/core/querying/sql-queries'},
{title:'Parallel EF Core operations',prompt:'How can you execute a few database requests with EF Core in parallel?',summary:'Use a separate context for each concurrent operation.',body:`<p>DbContext is not thread-safe and does not support overlapping operations, even if you only read. Task.WhenAll over two queries on one context is unsupported.</p><p>Create independent contexts through IDbContextFactory, start one operation on each, and await all before disposal. Independent contexts have separate trackers and normally separate connections; they do not automatically share a transaction or consistent snapshot.</p><p>Parallelism can reduce latency for independent reads, but increases database load and connection demand. Bound concurrency and compare with a single well-shaped query. Cancellation of one operation does not automatically cancel its siblings.</p>`,code:`await using var a = await factory.CreateDbContextAsync(ct);
await using var b = await factory.CreateDbContextAsync(ct);

var ordersTask = a.Orders.AsNoTracking()
    .Where(o => o.CustomerId == id).ToListAsync(ct);
var customerTask = b.Customers.AsNoTracking()
    .SingleOrDefaultAsync(c => c.Id == id, ct);

await Task.WhenAll(ordersTask, customerTask);
var orders = await ordersTask;
var customer = await customerTask;`,answer:'Use separate DbContext instances for concurrent database operations, often through IDbContextFactory, then await Task.WhenAll. A context cannot run overlapping queries; bound parallelism to protect the database.',nuance:'AsNoTracking and SQL Server MARS do not make DbContext safe for concurrent operations.',question:'Can two AsNoTracking queries run in Task.WhenAll on the same DbContext?',solution:'No. No-tracking changes tracking behavior, not context thread safety. Use separate context instances.',source:'https://learn.microsoft.com/en-us/ef/core/dbcontext-configuration/'},
{title:'Query splitting with AsSplitQuery',prompt:'What is query splitting (AsSplitQuery) and what performance problem does it solve?',summary:'Avoid multiplying rows across sibling collections.',body:`<p>Including multiple sibling collections in one joined query can produce a cartesian explosion. Ten items and ten payments for one order can generate 100 result rows, repeatedly transmitting parent data.</p><p>AsSplitQuery loads the graph using multiple SQL queries instead of one large join. It can reduce row multiplication, at the cost of extra round trips, possible buffering, and consistency gaps if data changes between queries.</p><p>It does not mean parallel execution. Use a suitable isolation strategy if a consistent snapshot is required. With Skip/Take on EF versions before 10, ordering must be fully unique; deterministic ordering remains a good practice.</p>`,code:`var orders = await db.Orders
    .Include(o => o.Items)
    .Include(o => o.Payments)
    .AsSplitQuery()
    .OrderBy(o => o.CreatedAt).ThenBy(o => o.Id)
    .Take(20)
    .ToListAsync(ct);`,answer:'AsSplitQuery uses multiple SQL queries to load related collections and avoid cartesian row multiplication. It trades that for more round trips and possible consistency and buffering costs. Measure the real graph and workload.',nuance:'Splitting is not a universal optimization and does not parallelize a DbContext. Projection may avoid retrieving the graph entirely.',question:'An order has 10 items and 10 payments. Why can sibling joins return 100 rows, and what does splitting trade off?',solution:'Each item joins with each payment. Splitting avoids that multiplication but adds queries, latency, and potential consistency gaps.',source:'https://learn.microsoft.com/en-us/ef/core/querying/single-split-queries'},
{title:'DbContext pooling',prompt:'Explain context pooling and how it helps high-throughput applications.',summary:'Reuse context instances while respecting request state.',body:`<p>Context pooling reuses DbContext instances after EF resets its own state, reducing allocation and initialization overhead. Configure AddDbContextPool or a pooled context factory.</p><p>It differs from connection pooling, which reuses database connections. OnConfiguring does not run per lease. Custom tenant state and manually opened driver state need deliberate handling. A leased context is still not safe for overlapping operations.</p><p>Benchmark the benefit when application-side overhead matters; pooling cannot fix inefficient SQL.</p>`,code:`builder.Services.AddDbContextPool<AppDbContext>(options =>
    options.UseSqlServer(connectionString));

// Factory alternative:
builder.Services.AddPooledDbContextFactory<AppDbContext>(options =>
    options.UseSqlServer(connectionString));

// Dispose each lease so it can return to the pool.`,answer:'Context pooling reuses reset context instances to reduce allocation and setup overhead. It is separate from connection pooling, and custom per-request state must be managed safely.',nuance:'The pool is not a concurrency limit for database work, and disposing a pooled context returns the lease rather than making one instance shareable.',question:'Does context pooling also pool connections or automatically reset your custom TenantId field?',solution:'Connection pooling is separate. EF resets its own state, not arbitrary custom request fields; tenant state must be managed explicitly.',source:'https://learn.microsoft.com/en-us/ef/core/performance/advanced-performance-topics'},
{title:'Explicit compiled queries',prompt:'How do compiled queries work and in what specific scenario do they provide a benefit?',summary:'Reduce repeated EF query-processing work in a measured hot path.',body:`<p>EF already caches query compilation by expression shape. EF.CompileQuery and EF.CompileAsyncQuery produce reusable delegates that bypass repeated expression-cache lookup.</p><p>The benefit is specific: extremely frequent, stable, parameterized queries where EF-side overhead is measurable compared with database time. Compiling does not cache rows or fix slow SQL, indexing, or network latency.</p><p>Use a static delegate, simple scalar parameters, and one compatible EF model. The delegate may serve different context instances concurrently; one context still cannot execute concurrent operations.</p>`,code:`private static readonly Func<AppDbContext, int, IAsyncEnumerable<Order>>
    OrdersForCustomer = EF.CompileAsyncQuery(
        (AppDbContext db, int customerId) =>
            db.Orders.AsNoTracking()
                .Where(o => o.CustomerId == customerId));

await foreach (var order in OrdersForCustomer(db, id)
    .WithCancellation(ct))
{
    // Consume streamed rows.
}`,answer:'Compiled queries create reusable delegates and bypass some repeated EF query processing beyond the normal query cache. They help measured high-frequency stable queries, not queries dominated by slow SQL or network time.',nuance:'Compiled query is not a compiled model or a result cache. Parameterize values to keep the query shape stable.',question:'Would compiling a query remove a two-second table scan? Are its returned rows cached?',solution:'No to both. Fix the query plan and indexes; compiled queries reduce EF-side processing, not database work or data freshness.',source:'https://learn.microsoft.com/en-us/ef/core/performance/advanced-performance-topics'},
{title:'Optimistic concurrency tokens',prompt:'How do you implement and resolve optimistic concurrency using RowVersion or concurrency tokens?',summary:'Detect stale writes without holding long-lived locks.',body:`<p>EF includes the original concurrency token in the UPDATE/DELETE predicate. If another writer changes the row, zero affected rows trigger DbUpdateConcurrencyException.</p><p>SQL Server rowversion is a database-generated byte sequence configured with IsRowVersion or Timestamp; it is not a date. Other providers may use application-managed tokens such as a GUID with IsConcurrencyToken.</p><p>Resolve conflicts by reloading, rejecting the stale write, or explicitly merging current and database values. If retrying, refresh original values after deciding the merge and bound retries. Handle concurrent deletion. For detached API updates, supply the client’s original token; merely reloading and using the newest token hides stale-client conflicts.</p>`,code:`modelBuilder.Entity<Order>().Property(o => o.Version).IsRowVersion();
// Order.Version: public byte[] Version { get; set; } = [];

db.Entry(order).Property(o => o.Version).OriginalValue = clientVersion;
try
{
    await db.SaveChangesAsync(ct);
}
catch (DbUpdateConcurrencyException ex)
{
    var values = await ex.Entries.Single().GetDatabaseValuesAsync(ct);
    if (values is null) { /* Row deleted: return not found/conflict. */ }
    else { /* Return a conflict with current values; let caller decide. */ }
}`,answer:'Configure a concurrency token so updates compare the original token. A stale write raises DbUpdateConcurrencyException. Resolve with reload, rejection, or an intentional merge; retry only after reconciling values and refreshing the original token.',nuance:'ExecuteUpdate/Delete do not automatically use tracked concurrency tokens. Add a token predicate and check the affected-row count yourself.',question:'Why does loading the newest row and ignoring the client’s old token fail to detect a stale API update?',solution:'The write compares against the newly loaded token, not the state the client actually edited. Set the original token from the client or perform an equivalent conditional update.',source:'https://learn.microsoft.com/en-us/ef/core/saving/concurrency'},
{title:'Interceptors for auditing and logging',prompt:'What are EF Core interceptors and how would you use them for auditing or logging?',summary:'Observe or change EF operations at extension points.',body:`<p>Interceptors can observe or modify commands, connections, transactions, and SaveChanges operations. SaveChangesInterceptor can stamp audit fields or create audit entries; DbCommandInterceptor can observe SQL commands and timing.</p><p>Register with AddInterceptors. If both synchronous and asynchronous saves are supported, implement both paths. Keep interceptor lifetime compatible with dependencies; shared interceptors must not retain mutable per-request state.</p><p>For ordinary logging, ILogger and EF diagnostic logging are often simpler. An audit written to a separate store is not automatically atomic with the business change. Guard against recursive SaveChanges and avoid recording secrets in parameters.</p>`,code:`public sealed class AuditInterceptor : SaveChangesInterceptor
{
    public override ValueTask<InterceptionResult<int>> SavingChangesAsync(
        DbContextEventData data, InterceptionResult<int> result,
        CancellationToken ct = default)
    {
        if (data.Context is { } db)
            foreach (var entry in db.ChangeTracker.Entries<Order>()
                .Where(e => e.State is EntityState.Added or EntityState.Modified))
                entry.Entity.UpdatedAt = DateTimeOffset.UtcNow;
        return ValueTask.FromResult(result);
    }
}
// Register: options.AddInterceptors(auditInterceptor);`,answer:'Interceptors hook EF operations such as commands or SaveChanges and can observe or alter behavior. I use save interceptors for audit metadata and command interceptors when logging alone is insufficient, while controlling lifetimes and transactional guarantees.',nuance:'The sample handles async saves only. ExecuteUpdate/Delete bypass SaveChanges and its interceptor, although command interception can still observe their SQL.',question:'Will a SaveChangesInterceptor stamp UpdatedAt for ExecuteUpdateAsync?',solution:'No. ExecuteUpdate executes directly without SaveChanges. Include the audit update in the set operation or use an appropriate database mechanism.',source:'https://learn.microsoft.com/en-us/ef/core/logging-events-diagnostics/interceptors'},
{title:'Set-based updates and deletes',prompt:'How do you handle batch operations (update/delete) in EF Core without loading entities into memory?',summary:'Modify matching rows directly with EF Core 7+.',body:`<p>ExecuteUpdateAsync and ExecuteDeleteAsync, introduced in EF Core 7 for supporting relational providers, translate a query into a set-based command without materializing or tracking entities. They execute immediately; no SaveChanges is needed.</p><p>They do not refresh already-tracked objects or invoke SaveChanges interceptors. Multiple calls do not automatically share one transaction. Add concurrency-token conditions and check row counts when needed.</p><p>Query filters participate in the source query, but database constraints still apply. ExecuteDelete does not perform client-side cascade actions. Batch insertion is a different problem; these APIs do not supply bulk insert.</p>`,code:`int updated = await db.Orders
    .Where(o => o.Status == "Pending" && o.CreatedAt < cutoff)
    .ExecuteUpdateAsync(s => s
        .SetProperty(o => o.Status, "Expired")
        .SetProperty(o => o.UpdatedAt, now), ct);

int deleted = await db.Orders
    .Where(o => o.IsDeleted && o.CreatedAt < cutoff)
    .ExecuteDeleteAsync(ct);

// Wrap both commands in an explicit transaction if needed.`,answer:'Use ExecuteUpdate or ExecuteDelete for set-based changes without loading rows. They execute immediately and bypass tracking and SaveChanges, so handle tracked state, transactions, audit behavior, and concurrency explicitly.',nuance:'A later SaveChanges on stale tracked entities can overwrite a set-based update. Avoid mixing approaches on the same tracked rows without reconciliation.',question:'Must you call SaveChanges after ExecuteUpdate? Will an already-tracked Order reflect the new database value?',solution:'No SaveChanges is required, and the tracked Order is not updated automatically. Reload or otherwise reconcile it.',source:'https://learn.microsoft.com/en-us/ef/core/saving/execute-insert-update-delete'},
{title:'Repository and unit of work',prompt:'What is the repository pattern vs. unit of work debate in modern EF Core?',summary:'Add abstractions only when they protect a useful boundary.',body:`<p>A repository offers a collection-like interface for domain data access. A unit of work coordinates changes as a logical operation. DbSet already has repository-like behavior; DbContext tracks changes and SaveChanges provides unit-of-work behavior.</p><p>A generic CRUD wrapper can duplicate EF, hide useful query features, or create an abstraction that still leaks IQueryable. Extra layers are not automatically beneficial.</p><p>A focused repository can encode aggregate rules, centralize complex queries, or offer a test-double boundary returning materialized results. Direct context use and repositories both have valid use cases. Test important SQL behavior against the real provider; mocking DbSet or IQueryable does not reproduce translation.</p>`,code:`public interface IOrderRepository
{
    Task<Order?> LoadForCheckoutAsync(int orderId, CancellationToken ct);
    void Add(Order order);
}

// If several repositories form one unit of work, share a context.
orders.Add(order);
// Make other related tracked changes...
await db.SaveChangesAsync(ct); // Commit at the use-case boundary.`,answer:'DbContext and DbSet already implement much of unit-of-work and repository behavior. I avoid redundant generic wrappers but use focused repositories when they enforce domain boundaries, reusable queries, or a deliberate testing seam.',nuance:'Calling SaveChanges inside every repository method can prevent coordinating a larger unit of work. Returning IQueryable also leaks provider and lifetime concerns.',question:'If two repositories each save immediately, what happens to a use case that must commit their changes together?',solution:'They may commit independently. Coordinate a shared context and commit at the use-case boundary, or deliberately wrap the steps in a shared transaction.',source:'https://learn.microsoft.com/en-us/ef/core/testing/choosing-a-testing-strategy'},
{title:'Production migration strategies',prompt:'Name the ways to apply migrations in production and mention their pros and cons.',summary:'Make schema deployment reviewed, repeatable, and compatible.',body:`<ul><li><strong>SQL scripts:</strong> reviewable and DBA-friendly; require controlled execution and the correct starting schema. Idempotent scripts inspect migration history, but do not make data-loss changes harmless.</li><li><strong>Migration bundles:</strong> deploy a built executable without requiring SDK/source on the target; require an appropriate runtime/target and deployment configuration.</li><li><strong>CLI database update:</strong> convenient for a controlled deployment job; needs tooling/project artifacts and offers less SQL review at execution time.</li><li><strong>Application startup MigrateAsync:</strong> convenient, but couples schema privileges and availability to startup. EF 9+ migration locking reduces competing migrators; mixed application-version compatibility remains your responsibility.</li></ul><p>Prefer a controlled deployment stage. Review destructive changes, back up and test recovery, and use expand/contract changes for rolling releases. EnsureCreated is not a migration deployment strategy.</p>`,code:`# Reviewable script for databases at different migration versions:
dotnet ef migrations script --idempotent -o migrations.sql

# Build a target-specific self-contained bundle:
dotnet ef migrations bundle --self-contained -r linux-x64

# Controlled tooling job:
dotnet ef database update

// Runtime option, chosen deliberately:
await db.Database.MigrateAsync(ct);`,answer:'Options include reviewed SQL scripts, migration bundles, a controlled CLI deployment job, or runtime MigrateAsync. Compare reviewability, tooling, permissions, startup risk, and rolling-release compatibility. I usually favor a separate controlled migration stage.',nuance:'Idempotent means migration-history-aware, not safe against every drift or data-loss scenario. Dropping a column can still break old replicas.',question:'Does an idempotent script make dropping a column safe during a rolling deployment?',solution:'No. Old replicas may still use the column. Use expand/contract deployment, verify data transitions, and remove the old schema only when consumers have migrated.',source:'https://learn.microsoft.com/en-us/ef/core/managing-schemas/migrations/applying'}
];
topics.push(...efTopics.map((t,i)=>({...t,id:25+i,group:'EF Core',module:'ef-core',questionNumber:i+1})));
sessions.push(
{title:'EF Core: model the data',subtitle:'Questions 1–5 · models and relationships',ids:[25,26,27,28,29],tasks:['Choose code-first or database-first for a shared production schema.','Configure Customer–Order as one-to-many and explain required vs optional.','Model a Student–Course join with an enrollment-date payload.','Compare FirstOrDefault and SingleOrDefault on zero, one, and two matches.','Generate a migration and inspect the keys, constraints, and delete behavior.']},
{title:'EF Core: control the query',subtitle:'Questions 6–10 · loading, filters and transactions',ids:[30,31,32,33,34],tasks:['Inspect generated SQL for eager loading and demonstrate an N+1 pattern.','Compare Where before and after AsEnumerable without confusing it with ToList.','Add soft-delete and tenant filters; test a deliberate filter bypass.','Group two database steps in one transaction and explain retry boundaries.','Configure a shadow audit column and project it in a no-tracking query.']},
{title:'EF Core: measure the hot path',subtitle:'Questions 11–15 · SQL, parallelism and performance',ids:[35,36,37,38,39],tasks:['Execute a parameterized SqlQuery into an unmapped DTO on EF Core 8+.','Run independent reads on separate contexts, then bound concurrency.','Compare sibling collection includes with AsSplitQuery and count rows/commands.','Distinguish context pooling from connection pooling and audit tenant state.','Benchmark a repeated query with and without explicit compilation.']},
{title:'EF Core: ship reliable changes',subtitle:'Questions 16–20 · concurrency, auditing and deployment',ids:[40,41,42,43,44],tasks:['Use two contexts to provoke a concurrency conflict and reject or merge it.','Preserve a client concurrency token on a detached API update.','Stamp audit metadata and explain why set-based changes bypass SaveChanges.','Execute a set-based update and verify tracked entities stay stale.','Choose a repository boundary and a production migration strategy.','Plan an expand/contract schema change that keeps old replicas working.']}
);
