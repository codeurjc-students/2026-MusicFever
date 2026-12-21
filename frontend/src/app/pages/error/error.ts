import { Component, signal, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, Router } from '@angular/router';

interface ErrorData{
  number: string,
  name: string,
  song: string,
  artist: string,
  description: string
}

const errors: Record<string, ErrorData> = {
  '404': {
    number: '404',
    name: 'Page Not Found',
    song: 'I still haven\'t found what I\'m looking for',
    artist: 'U2',
    description: 'The page you\'re looking for doesn\'t exist or may have been moved.'
  },
  '409': {
    number: '409',
    name: 'Conflict',
    song: 'Bad Blood',
    artist: 'Taylor Swift',
    description: 'Your Spotify account is not connected or needs to be reconnected.'
  },
  '500': {
    number: '500',
    name: 'Internal Server Error',
    song: 'Oops!... I did it again',
    artist: 'Britney Spears',
    description: 'Something went wrong on our side. Please try again in a moment.'
  },
  '502': {
    number: '502',
    name: 'Bad Gateway',
    song: 'The Sound of Silence',
    artist: 'Simon & Garfunkel',
    description: 'We\'re having trouble connecting to Spotify. Please try again later.'
  }
}

@Component({
  imports: [MatIconModule],
  selector: 'app-error',
  styleUrl: './error.css',
  templateUrl: './error.html',
})
export class ErrorPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  errorNumber = this.route.snapshot.queryParamMap.get('error') ?? '';

  errorResponse = signal<ErrorData>(
    errors[this.errorNumber] ?? errors['404']
  );

  goToHome(): void{
    void this.router.navigate(['/home']);
  }
}