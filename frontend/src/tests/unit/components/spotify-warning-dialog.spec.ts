import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatDialogHarness } from '@angular/material/dialog/testing';
import { MatButtonHarness } from '@angular/material/button/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { HarnessLoader } from '@angular/cdk/testing';
import { firstValueFrom } from 'rxjs';

import { SpotifyWarningDialog } from '../../../app/components/dialogs/spotify-warning-dialog/spotify-warning-dialog';

@Component({
    standalone: true,
    template: ''
})
class TestHostComponent {}

describe('SpotifyWarningDialog', () => {
    let fixture: ComponentFixture<TestHostComponent>;
    let dialog: MatDialog;
    let dialogRef: MatDialogRef<SpotifyWarningDialog, boolean>;
    let loader: HarnessLoader;
    let dialogHarness: MatDialogHarness;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [
                TestHostComponent,
                SpotifyWarningDialog,
                MatDialogModule
            ],
            providers: [
                provideNoopAnimations()
            ]
        }).compileComponents();

        fixture = TestBed.createComponent(TestHostComponent);
        dialog = TestBed.inject(MatDialog);

        fixture.detectChanges();

        loader = TestbedHarnessEnvironment.documentRootLoader(fixture);

        dialogRef = dialog.open<SpotifyWarningDialog, unknown, boolean>(SpotifyWarningDialog);

        fixture.detectChanges();

        dialogHarness = await loader.getHarness(MatDialogHarness);
    });

    afterEach(async () => {
        dialog.closeAll();
        await fixture.whenStable();
    });

    /* Dialog display */

    it('should display the Spotify connection warning', async () => {
        expect(await dialogHarness.getTitleText()).toBe('Spotify not connected');
    });

    it('should explain that rooms can be created without audio', async () => {
        const content = await dialogHarness.getContentText();

        expect(content).toContain('Your Spotify account is not connected.');
        expect(content).toContain('You can still create a room and manage its queue');
        expect(content).toContain('but no music will be played.');
    });

    it('should ask the user whether to continue without audio', async () => {
        const content = await dialogHarness.getContentText();

        expect(content).toContain('Do you want to continue without audio?');
    });

    it('should display the Back and Continue buttons', async () => {
        const buttons = await dialogHarness.getAllHarnesses(MatButtonHarness);

        expect(buttons.length).toBe(2);
        expect(await buttons[0].getText()).toBe('Back');
        expect(await buttons[1].getText()).toBe('Continue');
        expect(await buttons[0].isDisabled()).toBe(false);
        expect(await buttons[1].isDisabled()).toBe(false);
    });

    /* Dialog actions */

    it('should close the dialog and return false when Back is clicked', async () => {
        const result = firstValueFrom(dialogRef.afterClosed());

        const button = await dialogHarness.getHarness(MatButtonHarness.with({ text: 'Back' }));

        await button.click();

        expect(await result).toBe(false);
        expect(await loader.hasHarness(MatDialogHarness)).toBe(false);
    });

    it('should close the dialog and return true when Continue is clicked', async () => {
        const result = firstValueFrom(dialogRef.afterClosed());

        const button = await dialogHarness.getHarness(MatButtonHarness.with({ text: 'Continue' }));

        await button.click();

        expect(await result).toBe(true);
        expect(await loader.hasHarness(MatDialogHarness)).toBe(false);
    });

    it('should return undefined when the dialog is dismissed', async () => {
        const result = firstValueFrom(dialogRef.afterClosed());

        await dialogHarness.close();

        expect(await result).toBeUndefined();
        expect(await loader.hasHarness(MatDialogHarness)).toBe(false);
    });
});