import { generateUuidV7 } from '@borecount/core/base';
import { ApiKeyRole, generateApiKey, type ApplicationServices } from '@borecount/core/application';
import { createDbClient, createApplicationServices, createTenantProvisioningService } from '@borecount/postgres-adapter';

// Disposable local evaluation only. Each run creates a separate tenant.
// A deployed host must separate provisioning/runtime roles and durably retain onboarding commands.
export async function withLocalLedger(
  example: (services: ApplicationServices, scope: { tenantId: string; ledgerId: string; currency: string }) => Promise<void>,
) {
  const client = createDbClient();
  try {
    const tenantId = generateUuidV7(new Date());
    await createTenantProvisioningService(client).provisionTenant({
      tenantId, tenantName: 'Local Quick Start', keyName: 'Disposable example',
      role: ApiKeyRole.SERVICE, rawApiKey: generateApiKey(),
    });
    const services = createApplicationServices(client);
    await services.assets.create({ tenantId, code: 'USD', scale: 2 });
    const ledger = await services.ledgers.create({ tenantId, name: 'Quick Start' });
    await example(services, { tenantId, ledgerId: ledger.id, currency: 'USD' });
  } finally {
    await client.sql.end({ timeout: 5 });
  }
}
