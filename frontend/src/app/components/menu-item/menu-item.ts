import { Component, input, inject, computed } from '@angular/core';
import { RouterLink, Router, NavigationEnd } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map, startWith } from 'rxjs';

@Component({
  selector: 'app-menu-item',
  imports: [RouterLink, MatIconModule],
  templateUrl: './menu-item.html',
  styleUrl: './menu-item.css'
})
export class MenuItem {
  private readonly router = inject(Router);

  label = input.required<string>();
  icon = input.required<string>();
  route = input.required<string>();
  additionalRoutes = input<string[]>([]);

  private currentUrl = toSignal(
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd),
      map(() => this.router.url.split('?')[0].split('#')[0]),
      startWith(this.router.url.split('?')[0].split('#')[0])
    ),
    { requireSync: true }
  );

  isActive = computed(() =>
    [this.route(), ...this.additionalRoutes()].some(route =>
      this.currentUrl() === route ||
      this.currentUrl().startsWith(route + '/')
    )
  );
}