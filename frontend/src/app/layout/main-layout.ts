import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, NavigationEnd, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';

import { SideHeader } from './side-header/side-header';
import { TopHeader } from './top-header/top-header';
import { Footer } from './footer/footer';

@Component({
  selector: 'app-main-layout',
  imports: [RouterOutlet, SideHeader, TopHeader, Footer],
  templateUrl: './main-layout.html',
  styleUrl: './main-layout.css'
})
export class MainLayout {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  hideTopHeader = signal(false);
  hideFooter = signal(false);

  ngOnInit(): void {
    this.updateLayout();

    this.router.events.pipe(
        filter(event => event instanceof NavigationEnd)
    ).subscribe(() => {
        this.updateLayout();
    });
}

private updateLayout(): void {
    let currentRoute = this.route;

    while (currentRoute.firstChild) {
        currentRoute = currentRoute.firstChild;
    }

    this.hideTopHeader.set(
        currentRoute.snapshot.data['hideTopHeader'] === true
    );

    this.hideFooter.set(
        currentRoute.snapshot.data['hideFooter'] === true
    );
  }
}