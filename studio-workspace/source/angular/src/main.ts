import { afterNextRender, Component, computed, DestroyRef, ElementRef, inject, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import report from '../../shared/pilot-report.json';
import { invoiceView } from '../../shared/invoice-view.mjs';
import { nok } from '../../shared/money.mjs';
import { panelBridge } from '../../shared/protocol.mjs';

const embedded = window.parent !== window && new URLSearchParams(location.search).get('embedded') === '1';

@Component({
  selector: 'timbre-invoice',
  templateUrl: './panel.html',
})
class InvoicePanel {
  readonly bookings = report.bookings;
  readonly id = signal<string | null>(embedded ? null : (this.bookings[0]?.booking_id ?? null));
  readonly simulated = signal(false);
  readonly view = computed(() => invoiceView(report, this.id(), this.simulated()));
  readonly nok = nok;
  private bridge?: ReturnType<typeof panelBridge>;

  constructor() {
    const component = inject<ElementRef<HTMLElement>>(ElementRef);
    afterNextRender(() => {
      const main = component.nativeElement.querySelector('main');
      if (main) this.bridge = panelBridge(main, (id: string) => this.select(id, false));
    });
    inject(DestroyRef).onDestroy(() => this.bridge?.close());
  }

  select(id: string, announce = true) {
    if (!this.bookings.some(row => row.booking_id === id)) return;
    if (this.id() !== id) this.simulated.set(false);
    this.id.set(id);
    if (announce) this.bridge?.select(id);
  }
}

bootstrapApplication(InvoicePanel).catch(error => console.error('Invoice panel failed to start.', error));
