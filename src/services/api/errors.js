/**
 * Maps API error codes to user-facing Arabic messages. Raw server messages,
 * stack traces and SQL errors are never shown to users.
 */
const BY_CODE = {
  NETWORK_ERROR: 'تعذر الاتصال بالخادم. تحقق من اتصالك بالإنترنت ثم حاول مرة أخرى.',
  UNAUTHORIZED: 'انتهت جلستك أو أن بيانات الدخول غير صحيحة. يرجى تسجيل الدخول مرة أخرى.',
  TOKEN_EXPIRED: 'انتهت صلاحية الجلسة. يرجى تسجيل الدخول مرة أخرى.',
  FORBIDDEN: 'ليست لديك صلاحية لتنفيذ هذا الإجراء.',
  FEATURE_DISABLED: 'هذه الميزة غير متاحة حالياً.',
  NOT_FOUND: 'العنصر المطلوب غير موجود أو تم حذفه.',
  VALIDATION_ERROR: 'يرجى مراجعة البيانات المدخلة.',
  CONFLICT: 'هذا العنصر موجود بالفعل.',
  INVALID_STATE: 'لا يمكن تنفيذ هذا الإجراء في الحالة الحالية.',
  RATE_LIMITED: 'محاولات كثيرة جداً. يرجى الانتظار قليلاً ثم المحاولة مجدداً.',
  FILE_TOO_LARGE: 'حجم الملف يتجاوز الحد المسموح (50 ميجابايت).',
  IMAGE_TOO_LARGE: 'حجم الصورة يتجاوز الحد المسموح (10 ميجابايت).',
  SERVER_BUSY: 'الخادم مشغول حالياً. يرجى المحاولة مرة أخرى بعد لحظات.',
  UPLOAD_ERROR: 'تعذر رفع الملف. يرجى المحاولة مرة أخرى.',
  EMAIL_IN_USE: 'هذا البريد الإلكتروني مسجل بالفعل. جرّب تسجيل الدخول.',
  ACCOUNT_SUSPENDED: 'تم تعليق هذا الحساب. يرجى التواصل مع إدارة المنصة.',
  ACCOUNT_DEACTIVATED: 'هذا الحساب معطّل بطلب منك. يمكنك إعادة تفعيله الآن.',
  ACTIVE_CONTRACTS: 'لديك عقود جارية. أكمل العقود أو ألغِها قبل حذف حسابك.',
  BALANCE_REMAINING: 'لديك رصيد أو طلب سحب لم يُصرف بعد. اسحب رصيدك قبل حذف الحساب.',
  STORAGE_UNAVAILABLE: 'تعذر حفظ الملف حالياً. يرجى المحاولة بعد قليل.',
  ACCOUNT_EXISTS: 'يوجد حساب مسجل بهذا البريد الإلكتروني. سجّل الدخول بكلمة المرور لربط حساب قوقل به.',
  GOOGLE_NOT_CONFIGURED: 'تسجيل الدخول عبر قوقل غير مفعّل على الخادم حالياً.',
  GOOGLE_ALREADY_LINKED: 'حساب قوقل هذا مرتبط بحساب آخر.',
  REGISTRATION_EXPIRED: 'انتهت مهلة إكمال التسجيل. يرجى المتابعة مع قوقل مرة أخرى.',
  INVALID_RESET_TOKEN: 'رابط إعادة التعيين غير صالح أو منتهي الصلاحية. اطلب رابطاً جديداً.',
  FEATURED_REQUIRED: 'عرض العروض الأخرى ميزة خاصة بالمستقلين المميزين.',
  SUBSCRIPTION_PENDING: 'لديك طلب اشتراك بانتظار مراجعة الإدارة.',
  AUDIENCE_CHANGED: 'تغيّر عدد المستلمين منذ المراجعة. راجع الحملة وأكّد مرة أخرى.',
  DUPLICATE_PROPOSAL: 'لقد قدمت عرضاً على هذا المشروع بالفعل.',
  DUPLICATE_REVIEW: 'لقد قمت بتقييم هذا العقد بالفعل.',
  DUPLICATE_REPORT: 'لديك بلاغ مفتوح بالفعل على هذا العنصر.',
  PAYMENT_PENDING: 'يوجد إثبات دفع لهذا العقد بانتظار مراجعة الإدارة.',
  PAYMENT_APPROVED: 'تم سداد هذا العقد بالفعل.',
  EMAIL_NOT_VERIFIED: 'يرجى تأكيد بريدك الإلكتروني أولاً.',
  VERIFICATION_CODE_INVALID: 'رمز التأكيد غير صحيح.',
  VERIFICATION_CODE_EXPIRED: 'انتهت صلاحية الرمز. اطلب رمزاً جديداً.',
  VERIFICATION_TOO_MANY_ATTEMPTS: 'محاولات خاطئة كثيرة. اطلب رمزاً جديداً.',
  RESEND_TOO_SOON: 'يرجى الانتظار قليلاً قبل طلب رمز جديد.',
  EMAIL_DELIVERY_FAILED: 'تعذر إرسال البريد الإلكتروني حالياً. حاول مرة أخرى بعد قليل.',
  EMAIL_NOT_CONFIGURED: 'إرسال البريد الإلكتروني غير مفعّل على الخادم حالياً. تواصل مع إدارة المنصة.',
  INTERNAL_SERVER_ERROR: 'حدث خطأ غير متوقع في الخادم. يرجى المحاولة لاحقاً.',
};

// Selected backend business messages that are safe and useful to show.
const BY_MESSAGE = {
  'Invalid email or password': 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
  'Incorrect old password': 'كلمة المرور الحالية غير صحيحة.',
  'Incorrect password': 'كلمة المرور غير صحيحة.',
  'Your current password is incorrect': 'كلمة المرور الحالية غير صحيحة.',
  'Only active accounts can be verified': 'يمكن توثيق الحسابات النشطة فقط.',
  'This account was deleted by its owner and cannot be changed': 'حذف صاحب هذا الحساب حسابه، ولا يمكن تعديله.',
  'This project is no longer accepting proposals': 'هذا المشروع لم يعد يستقبل العروض.',
  'Only pending proposals can be changed': 'يمكن تعديل أو سحب العروض المعلقة فقط.',
  'Proposal is not pending': 'هذا العرض لم يعد معلقاً.',
  'Project is no longer open': 'المشروع لم يعد مفتوحاً.',
  'Only open projects can be edited': 'يمكن تعديل المشاريع المفتوحة فقط.',
  'Only open projects can be deleted': 'يمكن حذف المشاريع المفتوحة فقط.',
  'Only open projects can be closed': 'يمكن إغلاق المشاريع المفتوحة فقط.',
  'This project already has proposals. Close it instead of deleting it.': 'هذا المشروع لديه عروض بالفعل. يمكنك إغلاقه بدلاً من حذفه.',
  'This project is already closed': 'هذا المشروع مغلق بالفعل.',
  'A project with a hired freelancer cannot be closed. Cancel the contract instead.':
    'تم توظيف مستقل في هذا المشروع، فلا يمكن إغلاقه. يمكنك إلغاء العقد من صفحة العقد.',
  'A project with a hired freelancer cannot be deleted. Cancel the contract instead.':
    'تم توظيف مستقل في هذا المشروع، فلا يمكن حذفه. يمكنك إلغاء العقد من صفحة العقد.',
  'Only a closed project can be reopened': 'يمكن إعادة فتح المشاريع المغلقة فقط.',
  'The deadline has passed. Choose a new deadline to reopen the project.': 'انتهى موعد التسليم السابق. اختر موعداً جديداً لإعادة فتح المشروع.',
  'Work can only be submitted on an active contract': 'يمكن تسليم العمل على العقود السارية فقط.',
  "Your previous delivery is still awaiting the client's review": 'تسليمك السابق ما زال بانتظار مراجعة العميل.',
  'There is no submitted work to review': 'لا يوجد عمل مسلّم بانتظار المراجعة.',
  'Work has not been submitted for review': 'لم يتم تسليم العمل للمراجعة بعد.',
  'Reviews are available after the contract is completed': 'التقييم متاح بعد اكتمال العقد.',
  'This contract is not awaiting payment': 'هذا العقد لا ينتظر الدفع.',
  'Once payment is approved, only the platform administration can cancel this contract. Please open a dispute.':
    'بعد اعتماد الدفع لا يمكن إلغاء العقد إلا من قبل الإدارة. يمكنك فتح نزاع.',
  'The paid amount is less than the contract value. Reject the payment with a reason instead.':
    'المبلغ المدفوع أقل من قيمة العقد. يرجى رفض الدفعة مع ذكر السبب.',
  'Approve the withdrawal before recording the payout': 'يجب اعتماد طلب السحب قبل تسجيل التحويل.',
  'This withdrawal has already been paid': 'تم تسجيل تحويل هذا الطلب مسبقاً.',
  'The paid amount must equal the requested amount.': 'يجب أن يساوي المبلغ المحوّل المبلغ المطلوب.',
  'You cannot change the status of your own account': 'لا يمكنك تغيير حالة حسابك الخاص.',
  'The Google account email must match your account email.': 'يجب أن يطابق بريد حساب قوقل بريد حسابك.',
  'Your Google email address is not verified.': 'بريد حساب قوقل غير موثق.',
  'Google sign-in could not be verified. Please try again.': 'تعذر التحقق من تسجيل الدخول عبر قوقل. حاول مرة أخرى.',
  'Unsupported file type. Allowed: PDF, DOC, DOCX, ZIP, PNG, JPG, JPEG.': 'نوع الملف غير مدعوم. الأنواع المسموحة: PDF, DOC, DOCX, ZIP, PNG, JPG.',
  'The file content does not match its type.': 'محتوى الملف لا يطابق نوعه.',
  'Please upload an image (PNG or JPG).': 'يرجى رفع صورة بصيغة PNG أو JPG.',
  'Message cannot be empty': 'لا يمكن إرسال رسالة فارغة.',
  'You already have an open report for this item': 'لديك بلاغ مفتوح بالفعل على هذا العنصر.',
  'Please choose a valid category': 'يرجى اختيار تصنيف صالح.',
  // Withdrawal payouts and receipts
  'This withdrawal can no longer be paid': 'لم يعد بالإمكان تحويل هذا الطلب.',
  'This withdrawal has not been paid yet': 'لم يتم تحويل هذا الطلب بعد.',
  'You already confirmed receiving this payout': 'لقد أكدت استلام هذا المبلغ مسبقاً.',
  'You already reported this': 'تم تسجيل ردك مسبقاً.',
  'Not your withdrawal': 'هذا الطلب لا يخصك.',
  'One or more attachments are invalid.': 'يرجى رفع صورة إشعار التحويل مرة أخرى.',
  // Support chat
  'Support conversations are with clients and freelancers': 'المحادثات متاحة مع العملاء والمستقلين فقط.',
  'You are not a participant in this conversation': 'ليست لديك صلاحية لهذه المحادثة.',
  // Email campaigns
  'No client in this audience can receive emails.': 'لا يوجد عميل في هذه الفئة يمكنه استلام الرسائل.',
  'No freelancer in this audience can receive emails.': 'لا يوجد مستقل في هذه الفئة يمكنه استلام الرسائل.',
  'This payment method is not accepted at the moment': 'طريقة الدفع هذه غير مقبولة حالياً. اختر إحدى الطرق المعروضة.',
  // Featured program
  'This plan is no longer available': 'هذه الباقة لم تعد متاحة.',
  'Plan not found': 'الباقة غير موجودة.',
  'Subscriptions are not available yet. Please try again later.': 'الاشتراك غير متاح حالياً. يرجى المحاولة لاحقاً.',
  'Only a request awaiting review can be cancelled': 'يمكن إلغاء الطلبات التي بانتظار المراجعة فقط.',
  'This request is not awaiting review': 'هذا الطلب لم يعد بانتظار المراجعة.',
  'Only an approved subscription can be revoked': 'يمكن إلغاء الاشتراكات المعتمدة فقط.',
  'You cannot view the bids on this project': 'لا يمكنك عرض العروض على هذا المشروع.',
  'Email sending is not configured on the server (RESEND_API_KEY / EMAIL_FROM).': 'خدمة إرسال البريد غير مهيأة على الخادم.',
  'The email provider did not accept the test email. Check the sender domain in Resend.':
    'رفضت خدمة البريد الرسالة التجريبية. تحقق من توثيق نطاق المرسل في Resend.',
  'Only a campaign that is sending or paused can be cancelled': 'يمكن إيقاف الحملات الجارية أو المتوقفة مؤقتاً فقط.',
  'Only a paused campaign can be resumed': 'يمكن استئناف الحملات المتوقفة مؤقتاً فقط.',
  'Campaign not found': 'الحملة غير موجودة.',
  'This unsubscribe link is invalid.': 'رابط إلغاء الاشتراك غير صالح.',
  'Account not found': 'الحساب غير موجود.',
};

export const translateError = (code, message, status) => {
  if (message && BY_MESSAGE[message]) return BY_MESSAGE[message];
  // Below the platform minimum (set by the admins in USD, shown in SDG).
  const minimum = message && message.match(/^The amount must be at least ([\d,]+) SDG/);
  if (minimum) return `المبلغ أقل من الحد الأدنى المسموح به في المنصة (${minimum[1]} ج.س).`;
  if (message && message.startsWith('The requested amount exceeds your available balance')) {
    return 'المبلغ المطلوب يتجاوز رصيدك المتاح للسحب.';
  }
  if (code && BY_CODE[code]) return BY_CODE[code];
  if (status >= 500) return BY_CODE.INTERNAL_SERVER_ERROR;
  if (status === 404) return BY_CODE.NOT_FOUND;
  if (status === 403) return BY_CODE.FORBIDDEN;
  return 'حدث خطأ غير متوقع، يرجى المحاولة ثانية.';
};
