import { Card, Skeleton } from "@/shared/ui";

export function CustomersSkeleton() {
  return (
    <div aria-busy="true" aria-label="Cargando clientes" className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-4 w-64" />
      </div>
      <Skeleton className="h-12 w-full rounded-field" />
      <div className="grid gap-3 lg:grid-cols-2">
        {[0, 1, 2, 3].map((n) => (
          <Card key={n} padding="none" className="flex flex-col gap-2 p-4">
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="h-3.5 w-1/3" />
            <Skeleton className="h-3.5 w-2/3" />
          </Card>
        ))}
      </div>
    </div>
  );
}
