export type Handler<P> = (payload: P) => void;

type HandlerTable<M> = { [K in keyof M]?: Handler<M[K]>[] };

/** Synchronous typed pub/sub. Handlers run in subscription order; emit never allocates. */
export class EventBus<M> {
  private readonly handlers: HandlerTable<M> = {};

  on<K extends keyof M>(event: K, handler: Handler<M[K]>): () => void {
    const list: Handler<M[K]>[] = this.handlers[event] ?? [];
    list.push(handler);
    this.handlers[event] = list;
    return () => this.off(event, handler);
  }

  off<K extends keyof M>(event: K, handler: Handler<M[K]>): void {
    const list = this.handlers[event];
    if (!list) return;
    const index = list.indexOf(handler);
    if (index >= 0) list.splice(index, 1);
  }

  emit<K extends keyof M>(event: K, payload: M[K]): void {
    const list = this.handlers[event];
    if (!list) return;
    for (let i = 0; i < list.length; i++) list[i]?.(payload);
  }
}
