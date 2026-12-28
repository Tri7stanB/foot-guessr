import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { AppComponent } from './app.component';

describe('AppComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(AppComponent);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should render title', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Foot Guessr');
  });

  it('révèle un seul club quand deux contrats commencent la même année, et signale le prêt', () => {
    const club = (name: string) => ({ name, country: '', league: '' });
    const fixture = TestBed.createComponent(AppComponent);
    fixture.componentInstance.player.set({
      name: 'Joueur Test',
      birthDate: '1990-01-01',
      position: 'Milieu',
      nationality: 'France',
      retired: true,
      career: [
        { club: club('Propriétaire'), startYear: 2010, endYear: 2014, loan: false },
        { club: club('Emprunteur'), startYear: 2010, endYear: 2011, loan: true },
      ],
    });
    fixture.detectChanges();

    const career = (fixture.nativeElement as HTMLElement).querySelector('#career')!;
    career.querySelectorAll('button')[1].click();
    fixture.detectChanges();

    expect(career.querySelectorAll('button').length).toBe(1);
    expect(career.textContent).toContain('Emprunteur (prêt)');
    expect(career.textContent).not.toContain('Propriétaire');
  });
});
