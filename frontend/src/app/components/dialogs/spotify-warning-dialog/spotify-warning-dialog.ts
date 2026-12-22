import { Component } from '@angular/core';
import { MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

@Component({
    selector: 'app-spotify-warning-dialog',
    imports: [MatDialogModule, MatButtonModule, MatIconModule],
    templateUrl: './spotify-warning-dialog.html',
    styleUrl: './spotify-warning-dialog.css'
})
export class SpotifyWarningDialog {}