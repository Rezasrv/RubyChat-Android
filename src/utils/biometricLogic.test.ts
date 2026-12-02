import test from 'node:test';
import assert from 'node:assert/strict';
import {
  base64UrlToBuffer,
  bufferToBase64Url,
  enrollDeviceBiometric,
  isPlatformBiometricAvailable,
  verifyDeviceBiometric,
} from './biometricLogic';

test('bufferToBase64Url and base64UrlToBuffer round-trip cleanly', () => {
  const sample = new Uint8Array([10, 45, 99, 250, 128, 7]);
  const encoded = bufferToBase64Url(sample);
  assert.ok(encoded.length > 0);
  assert.equal(encoded.includes('='), false);
  const decoded = base64UrlToBuffer(encoded);
  assert.deepEqual(Array.from(decoded), Array.from(sample));
});

test('isPlatformBiometricAvailable returns false when PublicKeyCredential is missing', async () => {
  const avail = await isPlatformBiometricAvailable(undefined);
  assert.equal(avail, false);
});

test('verifyDeviceBiometric rejects cleanly without bypass when hardware or credential is absent', async () => {
  const noHardware = await verifyDeviceBiometric({
    credentialId: 'cred-123',
    credentialsContainer: undefined,
    publicKeyCredentialCtor: undefined,
  });
  assert.equal(noHardware.ok, false);
  assert.ok(noHardware.error);

  const mockPkc = {
    isUserVerifyingPlatformAuthenticatorAvailable: async () => true,
  } as unknown as typeof PublicKeyCredential;

  const missingCred = await verifyDeviceBiometric({
    credentialId: undefined,
    credentialsContainer: {
      get: async () => null,
      create: async () => null,
      store: async () => undefined,
      preventSilentAccess: async () => undefined,
    } as unknown as CredentialsContainer,
    publicKeyCredentialCtor: mockPkc,
  });
  assert.equal(missingCred.ok, false);

  const validCred = await verifyDeviceBiometric({
    credentialId: bufferToBase64Url(new Uint8Array([1, 2, 3, 4])),
    credentialsContainer: {
      get: async () => ({ id: 'cred-ok' } as unknown as Credential),
      create: async () => null,
      store: async () => undefined,
      preventSilentAccess: async () => undefined,
    } as unknown as CredentialsContainer,
    publicKeyCredentialCtor: mockPkc,
  });
  assert.equal(validCred.ok, true);
});

test('enrollDeviceBiometric succeeds only when hardware WebAuthn create returns rawId', async () => {
  const mockPkc = {
    isUserVerifyingPlatformAuthenticatorAvailable: async () => true,
  } as unknown as typeof PublicKeyCredential;

  const res = await enrollDeviceBiometric({
    username: '@arash',
    displayName: 'آرش',
    publicKeyCredentialCtor: mockPkc,
    credentialsContainer: {
      create: async () =>
        ({
          id: 'new-cred',
          rawId: new Uint8Array([9, 8, 7, 6]).buffer,
        }) as unknown as Credential,
      get: async () => null,
      store: async () => undefined,
      preventSilentAccess: async () => undefined,
    } as unknown as CredentialsContainer,
  });

  assert.equal(res.ok, true);
  assert.equal(res.credentialId, bufferToBase64Url(new Uint8Array([9, 8, 7, 6])));
});
