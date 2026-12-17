# t1：pretix 取消费用机制试跑（sqlite，本机）。运行：PRETIX_CONFIG_FILE=trials/pretix.cfg trials/.venv/bin/python -m pretix shell < trials/t1_pretix_cancel.py
import json, datetime
from decimal import Decimal
from django.utils.timezone import now
from django_scopes import scopes_disabled
from pretix.base.models import Organizer, Event, Order
out = {}
with scopes_disabled():
    o, _ = Organizer.objects.get_or_create(slug="trial", defaults={"name": "trial"})
    ev, _ = Event.objects.get_or_create(organizer=o, slug="w6", defaults={"name": "6人手作工坊（试跑）", "date_from": now() + datetime.timedelta(days=10), "currency": "CNY"})
    Order.objects.filter(event=ev).delete()
    od = Order.objects.create(event=ev, code="TST01", status=Order.STATUS_PAID, total=Decimal("128.00"), email="t@example.invalid", datetime=now(), expires=now() + datetime.timedelta(days=1), locale="zh-hans", sales_channel=o.sales_channels.first())
    res = []
    for pct in [0, 20, 50, 100]:
        ev.settings.cancel_allow_user_paid = True
        ev.settings.cancel_allow_user_paid_keep = Decimal("0.00")
        ev.settings.cancel_allow_user_paid_keep_percentage = Decimal(pct)
        ev.settings.cancel_allow_user_paid_keep_fees = False
        od = Order.objects.get(pk=od.pk)
        res.append({"keep_percentage": pct, "user_cancel_fee": str(od.user_cancel_fee), "refund": str(od.total - od.user_cancel_fee)})
    out = {"pretix_event": str(ev.name), "order_total": "128.00", "results": res}
json.dump(out, open("/workspace/chat-sites/19-micro-event-ledger/trials/t1_result.json", "w"), ensure_ascii=False, indent=1)
print(json.dumps(out, ensure_ascii=False))
