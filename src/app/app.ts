import { Component } from '@angular/core';
import { ChatBody } from './chat-body/chat-body';
import { Header } from './header/header';

@Component({
  imports: [Header, ChatBody],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {}
