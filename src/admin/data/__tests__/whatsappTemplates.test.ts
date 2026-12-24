import { describe, expect, it } from 'vitest';
import {
  OFFICIAL_SALES_DEFAULTS,
  PRESET_WHATSAPP_TEMPLATES,
  type TemplateVariableCustomization,
  buildTemplateDefFromMeta,
  computeTemplateSyncSummary,
  getTemplateKey,
  mergeSyncedAndPresetTemplates,
  renderTemplatePreview,
  resolveTemplateVariablesForContext,
  validateTemplateCustomization,
} from '@/admin/data/whatsappTemplates';
import {
  type AdminOrderRecord,
  buildDefaultParamsForOrder,
} from '@/admin/data/orderWhatsApp';

describe('whatsappTemplates sync & variable customization', () => {
  it('builds template defs from Meta payloads including header, body, footer, and examples', () => {
    const syncedAt = '2026-12-24T08:00:00.000Z';
    const def = buildTemplateDefFromMeta(
      {
        id: 'meta-123',
        name: 'order_ready_pickup',
        language: 'ar',
        category: 'UTILITY',
        status: 'APPROVED',
        header_text: 'إشعار طلب رقم {{1}}',
        header_example_params: ['NK-9001'],
        body: 'مرحباً {{1}}، طلبكم {{2}} جاهز للتسليم.',
        example_params: ['خالد', 'NK-9001'],
        footer_text: 'فحم النخلة — خدمة العملاء',
      },
      syncedAt,
    );

    expect(def.source).toBe('meta_synced');
    expect(def.metaId).toBe('meta-123');
    expect(def.lastSyncedAt).toBe(syncedAt);
    expect(def.headerText).toBe('إشعار طلب رقم {{1}}');
    expect(def.headerVariables).toHaveLength(1);
    expect(def.headerVariables?.[0].placeholder).toContain('NK-9001');
    expect(def.footerText).toBe('فحم النخلة — خدمة العملاء');
    expect(def.variables).toHaveLength(2);
    expect(def.variables[0].placeholder).toContain('خالد');
    expect(def.variables[1].placeholder).toContain('NK-9001');
  });

  it('merges synced Meta templates with presets and applies admin overrides without mutating inputs', () => {
    const presetCopy = JSON.stringify(PRESET_WHATSAPP_TEMPLATES);
    const synced = [
      buildTemplateDefFromMeta({
        name: 'order_confirmed',
        language: 'ar',
        category: 'UTILITY',
        body: 'أهلاً {{1}}، تم اعتماد طلبك {{2}} بقيمة {{3}} ريال.',
      }),
    ];
    const overrides: TemplateVariableCustomization[] = [
      {
        templateKey: getTemplateKey('order_confirmed', 'ar'),
        name: 'order_confirmed',
        language: 'ar',
        titleAr: 'تأكيد الطلب (مخصّص)',
        variables: [
          {
            index: 1,
            label: 'الاسم الكامل للعميل',
            placeholder: 'أ. محمد',
            binding: 'customer_name',
            defaultValue: 'عميلنا الكريم',
          },
          {
            index: 2,
            label: 'رقم المرجع',
            placeholder: 'NK-100',
            binding: 'order_ref',
          },
          {
            index: 3,
            label: 'المبلغ النهائي',
            placeholder: '500',
            binding: 'total_sar',
          },
        ],
        updatedAt: '2026-12-24T08:10:00.000Z',
      },
    ];

    const merged = mergeSyncedAndPresetTemplates(
      synced,
      PRESET_WHATSAPP_TEMPLATES,
      overrides,
    );

    const confirmed = merged.filter((t) => t.name === 'order_confirmed');
    expect(confirmed).toHaveLength(1);
    expect(confirmed[0].source).toBe('meta_synced');
    expect(confirmed[0].customized).toBe(true);
    expect(confirmed[0].titleAr).toBe('تأكيد الطلب (مخصّص)');
    expect(confirmed[0].variables[0].label).toBe('الاسم الكامل للعميل');
    expect(confirmed[0].variables[0].binding).toBe('customer_name');
    expect(confirmed[0].variables[0].defaultValue).toBe('عميلنا الكريم');
    // Unchanged preset remains present
    expect(merged.some((t) => t.name === 'sample_dispatched')).toBe(true);
    // Source preset array untouched
    expect(JSON.stringify(PRESET_WHATSAPP_TEMPLATES)).toBe(presetCopy);
  });

  it('computes accurate Meta sync diffs (added, updated, unchanged, removed)', () => {
    const prev = [
      buildTemplateDefFromMeta({
        name: 'alpha_tpl',
        language: 'ar',
        category: 'UTILITY',
        body: 'نص قديم {{1}}',
      }),
      buildTemplateDefFromMeta({
        name: 'beta_tpl',
        language: 'ar',
        category: 'UTILITY',
        body: 'ثابت {{1}}',
      }),
      buildTemplateDefFromMeta({
        name: 'removed_tpl',
        language: 'ar',
        category: 'MARKETING',
        body: 'تم حذفه',
      }),
    ];

    const next = [
      buildTemplateDefFromMeta({
        name: 'alpha_tpl',
        language: 'ar',
        category: 'UTILITY',
        body: 'نص محدّث {{1}}',
      }),
      buildTemplateDefFromMeta({
        name: 'beta_tpl',
        language: 'ar',
        category: 'UTILITY',
        body: 'ثابت {{1}}',
      }),
      buildTemplateDefFromMeta({
        name: 'new_tpl',
        language: 'en_US',
        category: 'UTILITY',
        body: 'Hello {{1}}',
      }),
    ];

    expect(computeTemplateSyncSummary(prev, next)).toEqual({
      added: 1,
      updated: 1,
      unchanged: 1,
      removed: 1,
      total: 3,
    });
  });

  it('resolves bindings, official sales defaults, and static defaults cleanly', () => {
    const values = resolveTemplateVariablesForContext(
      [
        { index: 1, label: 'العميل', placeholder: '', binding: 'customer_name' },
        { index: 2, label: 'الهاتف الرسمي', placeholder: '', binding: 'sales_phone' },
        { index: 3, label: 'البريد الرسمي', placeholder: '', binding: 'sales_email' },
        {
          index: 4,
          label: 'توقيع ثابت',
          placeholder: '',
          binding: 'static_default',
          defaultValue: 'فريق المبيعات',
        },
        {
          index: 5,
          label: 'يدوي',
          placeholder: '',
          binding: 'manual',
          defaultValue: 'قيمة افتراضية',
        },
      ],
      { customer_name: 'شركة النخيل' },
    );

    expect(values).toEqual([
      'شركة النخيل',
      OFFICIAL_SALES_DEFAULTS.sales_phone,
      OFFICIAL_SALES_DEFAULTS.sales_email,
      'فريق المبيعات',
      'قيمة افتراضية',
    ]);

    expect(
      renderTemplatePreview('مرحباً {{1}}، تواصل عبر {{2}}', [values[0], values[1]]),
    ).toBe(`مرحباً شركة النخيل، تواصل عبر ${OFFICIAL_SALES_DEFAULTS.sales_phone}`);
  });

  it('validates template variable customizations strictly', () => {
    expect(
      validateTemplateCustomization({
        templateKey: 'order_confirmed::ar',
        name: 'order_confirmed',
        language: 'ar',
        variables: [{ index: 1, label: 'اسم العميل', placeholder: 'أ. سالم' }],
        updatedAt: '2026-12-24T08:00:00.000Z',
      }),
    ).toEqual({ ok: true });

    const invalidName = validateTemplateCustomization({
      templateKey: 'Invalid::ar',
      name: 'Invalid-Name',
      language: 'ar',
      variables: [],
      updatedAt: '2026-12-24T08:00:00.000Z',
    });
    expect(invalidName.ok).toBe(false);

    const emptyLabel = validateTemplateCustomization({
      templateKey: 'order_confirmed::ar',
      name: 'order_confirmed',
      language: 'ar',
      variables: [{ index: 1, label: '   ', placeholder: '' }],
      updatedAt: '2026-12-24T08:00:00.000Z',
    });
    expect(emptyLabel.ok).toBe(false);

    const hugeDefault = validateTemplateCustomization({
      templateKey: 'order_confirmed::ar',
      name: 'order_confirmed',
      language: 'ar',
      variables: [
        {
          index: 1,
          label: 'ملاحظة',
          placeholder: '',
          defaultValue: 'x'.repeat(241),
        },
      ],
      updatedAt: '2026-12-24T08:00:00.000Z',
    });
    expect(hugeDefault.ok).toBe(false);
  });

  it('honors customized variable bindings when building order WhatsApp defaults', () => {
    const order: AdminOrderRecord = {
      id: 'abcd1234-5678-9012-3456-789012345678',
      company_name: 'مؤسسة الواحة',
      contact_name: 'سعيد الحربي',
      phone: '0551234567',
      product_type: 'فحم جوز الهند الفاخر',
      quantity: 20,
      unit: 'كرتون',
      status: 'confirmed',
      city: 'الرياض',
      total_sar: 1850,
      created_at: '2026-12-24T07:00:00.000Z',
    };

    const customConfirmed = {
      ...PRESET_WHATSAPP_TEMPLATES.find((t) => t.name === 'order_confirmed')!,
      customized: true,
      variables: [
        { index: 1, label: 'المنشأة', placeholder: '', binding: 'company_name' as const },
        { index: 2, label: 'المنتج', placeholder: '', binding: 'product_name' as const },
        { index: 3, label: 'المدينة', placeholder: '', binding: 'city' as const },
      ],
    };

    expect(buildDefaultParamsForOrder(order, 'order_confirmed', customConfirmed)).toEqual([
      'مؤسسة الواحة',
      'فحم جوز الهند الفاخر',
      'الرياض',
    ]);

    // Fallback without customization preserves legacy mapping
    expect(buildDefaultParamsForOrder(order, 'order_confirmed')).toEqual([
      'سعيد الحربي',
      'NK-ABCD1234',
      '1850',
    ]);
  });
});
