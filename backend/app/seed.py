import datetime
import random
from sqlalchemy.orm import Session
from . import models


def seed(db: Session):
    now = datetime.datetime.utcnow()

    # ── Warehouses ────────────────────────────────────────────────────────────
    warehouses = [
        models.Warehouse(
            id=1,
            name="Warehouse A - Main Hub",
            location="123 Industrial Blvd, Chicago IL",
            capacity=50000,
            current_usage=32000,
            description="Primary distribution hub for all categories",
            is_active=True,
            created_at=now - datetime.timedelta(days=365),
        ),
        models.Warehouse(
            id=2,
            name="Warehouse B - Electronics",
            location="456 Tech Park, Austin TX",
            capacity=25000,
            current_usage=18000,
            description="Specialized facility for electronics storage",
            is_active=True,
            created_at=now - datetime.timedelta(days=300),
        ),
        models.Warehouse(
            id=3,
            name="Cold Storage C",
            location="789 Freight Lane, Seattle WA",
            capacity=15000,
            current_usage=9000,
            description="Temperature-controlled cold storage for perishables",
            is_active=True,
            created_at=now - datetime.timedelta(days=200),
        ),
    ]
    for w in warehouses:
        db.add(w)
    db.flush()

    # ── Inventory Items ───────────────────────────────────────────────────────
    items_data = [
        # Electronics
        dict(sku="ELC-MON-001", name="Samsung 4K Monitor 27\"", category="Electronics",
             purchase_price=280.00, selling_price=449.99, quantity=85, warehouse_id=2,
             bin_location="A-01-B1", supplier="TechSource Electronics",
             reorder_threshold=20, min_stock=10, unit="pcs",
             tags="monitor,display,samsung,4k",
             description="27-inch 4K UHD IPS panel, 60Hz, USB-C connectivity"),
        dict(sku="ELC-LAP-002", name="Apple MacBook Pro 14\"", category="Electronics",
             purchase_price=1750.00, selling_price=2399.99, quantity=32, warehouse_id=2,
             bin_location="A-01-C2", supplier="TechSource Electronics",
             reorder_threshold=10, min_stock=5, unit="pcs",
             tags="laptop,apple,macbook,pro",
             description="M3 Pro chip, 18GB RAM, 512GB SSD"),
        dict(sku="ELC-MOU-003", name="Logitech MX Master 3 Mouse", category="Electronics",
             purchase_price=65.00, selling_price=99.99, quantity=150, warehouse_id=2,
             bin_location="A-02-A1", supplier="TechSource Electronics",
             reorder_threshold=30, min_stock=15, unit="pcs",
             tags="mouse,logitech,wireless,ergonomic",
             description="Advanced wireless mouse, 7-button, 8000 DPI"),
        dict(sku="ELC-HUB-004", name="USB-C Hub 7-Port", category="Electronics",
             purchase_price=28.00, selling_price=54.99, quantity=6, warehouse_id=2,
             bin_location="A-02-B2", supplier="TechSource Electronics",
             reorder_threshold=25, min_stock=10, unit="pcs",
             tags="usb,hub,usb-c,adapter",
             description="7-in-1 USB-C hub with 4K HDMI, PD charging"),
        dict(sku="ELC-KEY-005", name="Mechanical Keyboard TKL", category="Electronics",
             purchase_price=75.00, selling_price=129.99, quantity=4, warehouse_id=2,
             bin_location="A-02-C3", supplier="TechSource Electronics",
             reorder_threshold=20, min_stock=8, unit="pcs",
             tags="keyboard,mechanical,gaming,rgb",
             description="Tenkeyless layout, Cherry MX switches, RGB backlight"),
        dict(sku="ELC-AUD-006", name="Sony WH-1000XM5 Headphones", category="Electronics",
             purchase_price=220.00, selling_price=349.99, quantity=55, warehouse_id=2,
             bin_location="A-03-A1", supplier="TechSource Electronics",
             reorder_threshold=15, min_stock=8, unit="pcs",
             tags="headphones,sony,anc,wireless",
             description="Industry-leading noise cancellation, 30hr battery"),
        dict(sku="ELC-TAB-007", name="iPad Pro 12.9\"", category="Electronics",
             purchase_price=900.00, selling_price=1299.99, quantity=28, warehouse_id=2,
             bin_location="A-03-B2", supplier="TechSource Electronics",
             reorder_threshold=10, min_stock=5, unit="pcs",
             tags="tablet,apple,ipad,pro",
             description="M2 chip, Liquid Retina XDR display, WiFi + 5G"),
        dict(sku="ELC-CHR-008", name="Gaming Chair RGB", category="Electronics",
             purchase_price=180.00, selling_price=289.99, quantity=22, warehouse_id=1,
             bin_location="B-01-A1", supplier="TechSource Electronics",
             reorder_threshold=8, min_stock=4, unit="pcs",
             tags="gaming,chair,rgb,ergonomic",
             description="Ergonomic racing style, RGB lighting, lumbar support"),
        dict(sku="ELC-CAM-009", name="Webcam 4K Ultra HD", category="Electronics",
             purchase_price=85.00, selling_price=149.99, quantity=3, warehouse_id=2,
             bin_location="A-03-C3", supplier="TechSource Electronics",
             reorder_threshold=20, min_stock=10, unit="pcs",
             tags="webcam,camera,4k,streaming",
             description="4K/30fps, built-in mic, auto-focus, low light"),
        dict(sku="ELC-SSD-010", name="External SSD 2TB", category="Electronics",
             purchase_price=120.00, selling_price=189.99, quantity=78, warehouse_id=2,
             bin_location="A-04-A1", supplier="TechSource Electronics",
             reorder_threshold=25, min_stock=12, unit="pcs",
             tags="ssd,storage,external,portable",
             description="USB 3.2 Gen 2, 1050MB/s read, rugged design"),

        # Clothing
        dict(sku="CLT-SNK-001", name="Nike Air Max 270", category="Clothing",
             purchase_price=85.00, selling_price=149.99, quantity=200, warehouse_id=1,
             bin_location="C-01-A1", supplier="Global Apparel Co",
             reorder_threshold=50, min_stock=25, unit="pcs",
             tags="shoes,nike,airmax,sneakers",
             description="Men's running shoes, Air unit heel, mesh upper"),
        dict(sku="CLT-SNK-002", name="Adidas Ultraboost 22", category="Clothing",
             purchase_price=90.00, selling_price=159.99, quantity=175, warehouse_id=1,
             bin_location="C-01-B2", supplier="Global Apparel Co",
             reorder_threshold=50, min_stock=25, unit="pcs",
             tags="shoes,adidas,ultraboost,running",
             description="Premium running shoes with Boost midsole technology"),
        dict(sku="CLT-JNS-001", name="Levi's 501 Original Jeans", category="Clothing",
             purchase_price=38.00, selling_price=69.99, quantity=320, warehouse_id=1,
             bin_location="C-02-A1", supplier="Global Apparel Co",
             reorder_threshold=80, min_stock=40, unit="pcs",
             tags="jeans,levis,denim,classic",
             description="Original fit straight leg, 100% cotton denim"),
        dict(sku="CLT-TEE-001", name="Under Armour Tech Tee", category="Clothing",
             purchase_price=18.00, selling_price=34.99, quantity=450, warehouse_id=1,
             bin_location="C-02-B2", supplier="Global Apparel Co",
             reorder_threshold=100, min_stock=50, unit="pcs",
             tags="tshirt,underarmour,sports,training",
             description="HeatGear fabric, anti-odor technology, loose fit"),
        dict(sku="CLT-JKT-001", name="Columbia Fleece Jacket", category="Clothing",
             purchase_price=45.00, selling_price=84.99, quantity=130, warehouse_id=1,
             bin_location="C-03-A1", supplier="Global Apparel Co",
             reorder_threshold=40, min_stock=20, unit="pcs",
             tags="jacket,columbia,fleece,outdoor",
             description="Full-zip fleece, pockets, Columbia logo"),
        dict(sku="CLT-BOT-001", name="Timberland Premium Boots", category="Clothing",
             purchase_price=95.00, selling_price=179.99, quantity=88, warehouse_id=1,
             bin_location="C-03-B2", supplier="Global Apparel Co",
             reorder_threshold=30, min_stock=15, unit="pcs",
             tags="boots,timberland,waterproof,outdoor",
             description="6-inch waterproof leather boot, nubuck upper"),
        dict(sku="CLT-SNG-001", name="Ray-Ban Classic Sunglasses", category="Clothing",
             purchase_price=80.00, selling_price=149.99, quantity=95, warehouse_id=1,
             bin_location="C-04-A1", supplier="Global Apparel Co",
             reorder_threshold=25, min_stock=12, unit="pcs",
             tags="sunglasses,rayban,uv,classic",
             description="Wayfarer style, UV400 protection, acetate frame"),
        dict(sku="CLT-CAP-001", name="Oakley Sports Cap", category="Clothing",
             purchase_price=22.00, selling_price=44.99, quantity=7, warehouse_id=1,
             bin_location="C-04-B2", supplier="Global Apparel Co",
             reorder_threshold=30, min_stock=15, unit="pcs",
             tags="cap,oakley,sports,hat",
             description="Moisture-wicking, adjustable strap, UV protection"),

        # Food & Beverage
        dict(sku="FDB-COF-001", name="Premium Coffee Beans 1kg", category="Food & Beverage",
             purchase_price=18.00, selling_price=34.99, quantity=380, warehouse_id=3,
             bin_location="F-01-A1", supplier="FoodVault Inc",
             reorder_threshold=100, min_stock=50, unit="kg",
             tags="coffee,beans,premium,arabica",
             description="Single-origin Arabica, medium roast, 1kg bag",
             expiration_date=now + datetime.timedelta(days=180)),
        dict(sku="FDB-TEA-001", name="Green Tea Organic 500g", category="Food & Beverage",
             purchase_price=12.00, selling_price=24.99, quantity=5, warehouse_id=3,
             bin_location="F-01-B2", supplier="FoodVault Inc",
             reorder_threshold=80, min_stock=40, unit="g",
             tags="tea,green,organic,health",
             description="Certified organic green tea, whole leaf, 500g",
             expiration_date=now + datetime.timedelta(days=365)),
        dict(sku="FDB-PRT-001", name="Protein Bars Box 24pk", category="Food & Beverage",
             purchase_price=28.00, selling_price=49.99, quantity=220, warehouse_id=3,
             bin_location="F-02-A1", supplier="FoodVault Inc",
             reorder_threshold=60, min_stock=30, unit="box",
             tags="protein,bars,fitness,nutrition",
             description="20g protein per bar, low sugar, 6 flavors",
             expiration_date=now + datetime.timedelta(days=90)),
        dict(sku="FDB-ENG-001", name="Energy Drinks Case 24", category="Food & Beverage",
             purchase_price=22.00, selling_price=38.99, quantity=145, warehouse_id=3,
             bin_location="F-02-B2", supplier="FoodVault Inc",
             reorder_threshold=50, min_stock=24, unit="case",
             tags="energy,drinks,caffeine,sports",
             description="250ml cans, 80mg caffeine, B-vitamins",
             expiration_date=now + datetime.timedelta(days=120)),
        dict(sku="FDB-OIL-001", name="Olive Oil Extra Virgin 5L", category="Food & Beverage",
             purchase_price=32.00, selling_price=59.99, quantity=95, warehouse_id=3,
             bin_location="F-03-A1", supplier="FoodVault Inc",
             reorder_threshold=30, min_stock=15, unit="L",
             tags="olive,oil,cooking,mediterranean",
             description="Cold-pressed extra virgin, 5L tin, first harvest",
             expiration_date=now + datetime.timedelta(days=540)),
        dict(sku="FDB-VIT-001", name="Vitamin C Supplements 1000mg", category="Food & Beverage",
             purchase_price=9.00, selling_price=19.99, quantity=8, warehouse_id=3,
             bin_location="F-03-B2", supplier="FoodVault Inc",
             reorder_threshold=100, min_stock=50, unit="bottle",
             tags="vitamins,supplements,health,immunity",
             description="1000mg Vitamin C, 120 tablets, time-release",
             expiration_date=now + datetime.timedelta(days=730)),

        # Industrial
        dict(sku="IND-SHL-001", name="Heavy Duty Shelving Unit", category="Industrial",
             purchase_price=120.00, selling_price=219.99, quantity=42, warehouse_id=1,
             bin_location="D-01-A1", supplier="IndustrialPro Supply",
             reorder_threshold=10, min_stock=5, unit="pcs",
             tags="shelving,storage,industrial,heavy-duty",
             description="5-tier steel shelving, 1000lb capacity, adjustable"),
        dict(sku="IND-PLT-001", name="Pallet Jack 2500lb", category="Industrial",
             purchase_price=380.00, selling_price=599.99, quantity=8, warehouse_id=1,
             bin_location="D-01-B2", supplier="IndustrialPro Supply",
             reorder_threshold=3, min_stock=2, unit="pcs",
             tags="pallet,jack,forklift,warehouse",
             description="Manual hydraulic pallet jack, 2500lb capacity"),
        dict(sku="IND-GLV-001", name="Safety Gloves Box 100", category="Industrial",
             purchase_price=28.00, selling_price=49.99, quantity=75, warehouse_id=1,
             bin_location="D-02-A1", supplier="IndustrialPro Supply",
             reorder_threshold=20, min_stock=10, unit="box",
             tags="gloves,safety,protection,industrial",
             description="Cut-resistant Level 5, latex-free, 100 per box"),
        dict(sku="IND-BAT-001", name="Forklift Battery 48V", category="Industrial",
             purchase_price=1200.00, selling_price=1899.99, quantity=5, warehouse_id=1,
             bin_location="D-02-B2", supplier="IndustrialPro Supply",
             reorder_threshold=2, min_stock=1, unit="pcs",
             tags="battery,forklift,industrial,48v",
             description="48V lead-acid battery, 500Ah, 5-year warranty"),
        dict(sku="IND-WRP-001", name="Shrink Wrap Rolls", category="Industrial",
             purchase_price=15.00, selling_price=27.99, quantity=180, warehouse_id=1,
             bin_location="D-03-A1", supplier="IndustrialPro Supply",
             reorder_threshold=40, min_stock=20, unit="roll",
             tags="shrink,wrap,packaging,industrial",
             description="18\" x 1500ft, 80 gauge, clear stretch film"),
        dict(sku="IND-ZTI-001", name="Zip Ties Assorted 500pk", category="Industrial",
             purchase_price=8.00, selling_price=14.99, quantity=3, warehouse_id=1,
             bin_location="D-03-B2", supplier="IndustrialPro Supply",
             reorder_threshold=30, min_stock=15, unit="pack",
             tags="zip,ties,cable,management",
             description="Assorted sizes 4\"-12\", UV resistant nylon"),

        # Medical / Pharma
        dict(sku="MED-MSK-001", name="N95 Masks Box 50", category="Medical",
             purchase_price=22.00, selling_price=44.99, quantity=280, warehouse_id=3,
             bin_location="M-01-A1", supplier="MedSupply Corp",
             reorder_threshold=60, min_stock=30, unit="box",
             tags="masks,n95,ppe,medical",
             description="NIOSH-approved N95 respirators, 50 per box",
             expiration_date=now + datetime.timedelta(days=1095)),
        dict(sku="MED-GLV-001", name="Nitrile Gloves L 100pk", category="Medical",
             purchase_price=12.00, selling_price=22.99, quantity=350, warehouse_id=3,
             bin_location="M-01-B2", supplier="MedSupply Corp",
             reorder_threshold=80, min_stock=40, unit="box",
             tags="gloves,nitrile,medical,ppe",
             description="Powder-free nitrile, size Large, 100 per box"),
        dict(sku="MED-FAK-001", name="First Aid Kit Deluxe", category="Medical",
             purchase_price=35.00, selling_price=64.99, quantity=60, warehouse_id=1,
             bin_location="M-02-A1", supplier="MedSupply Corp",
             reorder_threshold=15, min_stock=8, unit="pcs",
             tags="first,aid,kit,emergency",
             description="200-piece kit, OSHA compliant, hard case"),
        dict(sku="MED-THM-001", name="Digital Thermometer", category="Medical",
             purchase_price=14.00, selling_price=29.99, quantity=120, warehouse_id=1,
             bin_location="M-02-B2", supplier="MedSupply Corp",
             reorder_threshold=30, min_stock=15, unit="pcs",
             tags="thermometer,digital,medical,health",
             description="Infrared non-contact, 0.5s reading, FDA cleared"),
        dict(sku="MED-SAN-001", name="Hand Sanitizer 1L", category="Medical",
             purchase_price=6.00, selling_price=12.99, quantity=500, warehouse_id=3,
             bin_location="M-03-A1", supplier="MedSupply Corp",
             reorder_threshold=100, min_stock=50, unit="bottle",
             tags="sanitizer,hand,hygiene,70%",
             description="70% isopropyl alcohol, aloe vera formula, 1L pump"),

        # Office
        dict(sku="OFF-PAP-001", name="A4 Paper Box 5 Reams", category="Office",
             purchase_price=22.00, selling_price=39.99, quantity=210, warehouse_id=1,
             bin_location="O-01-A1", supplier="IndustrialPro Supply",
             reorder_threshold=50, min_stock=25, unit="box",
             tags="paper,a4,office,printing",
             description="80gsm A4 paper, 500 sheets/ream, 5 reams per box"),
        dict(sku="OFF-STP-001", name="Heavy Duty Stapler", category="Office",
             purchase_price=18.00, selling_price=34.99, quantity=65, warehouse_id=1,
             bin_location="O-01-B2", supplier="IndustrialPro Supply",
             reorder_threshold=20, min_stock=10, unit="pcs",
             tags="stapler,office,heavy-duty,binding",
             description="60-sheet capacity, full-strip, jam-resistant"),
        dict(sku="OFF-MRK-001", name="Whiteboard Markers Set", category="Office",
             purchase_price=8.00, selling_price=15.99, quantity=5, warehouse_id=1,
             bin_location="O-02-A1", supplier="IndustrialPro Supply",
             reorder_threshold=25, min_stock=12, unit="set",
             tags="markers,whiteboard,office,colors",
             description="8-color set, chisel tip, low-odor, erasable"),
        dict(sku="OFF-CAB-001", name="Filing Cabinet 4-Drawer", category="Office",
             purchase_price=145.00, selling_price=269.99, quantity=18, warehouse_id=1,
             bin_location="O-02-B2", supplier="IndustrialPro Supply",
             reorder_threshold=5, min_stock=3, unit="pcs",
             tags="filing,cabinet,office,storage",
             description="Steel lateral file cabinet, 4-drawer, lockable"),

        # Extra Electronics
        dict(sku="ELC-RTR-011", name="WiFi 6 Router AX3000", category="Electronics",
             purchase_price=95.00, selling_price=169.99, quantity=48, warehouse_id=2,
             bin_location="A-04-B2", supplier="TechSource Electronics",
             reorder_threshold=15, min_stock=8, unit="pcs",
             tags="router,wifi6,networking,ax3000",
             description="Dual-band WiFi 6, 3000Mbps, 4 antennas"),
        dict(sku="ELC-PWR-012", name="UPS 1500VA Power Backup", category="Electronics",
             purchase_price=130.00, selling_price=219.99, quantity=25, warehouse_id=2,
             bin_location="A-05-A1", supplier="TechSource Electronics",
             reorder_threshold=10, min_stock=5, unit="pcs",
             tags="ups,power,backup,surge",
             description="1500VA/900W, 8 outlets, LCD display, AVR"),
        dict(sku="ELC-MON-013", name="27\" Curved Gaming Monitor 165Hz", category="Electronics",
             purchase_price=310.00, selling_price=499.99, quantity=38, warehouse_id=2,
             bin_location="A-05-B2", supplier="TechSource Electronics",
             reorder_threshold=12, min_stock=6, unit="pcs",
             tags="monitor,gaming,curved,165hz",
             description="1ms, 165Hz, HDR400, 1440p resolution"),

        # Extra Industrial
        dict(sku="IND-CAM-014", name="Security Camera IP PoE", category="Industrial",
             purchase_price=55.00, selling_price=99.99, quantity=72, warehouse_id=1,
             bin_location="D-04-A1", supplier="IndustrialPro Supply",
             reorder_threshold=20, min_stock=10, unit="pcs",
             tags="camera,security,ip,poe",
             description="4MP, IR night vision 30m, weatherproof IP67"),
        dict(sku="IND-LBL-015", name="Label Printer Thermal", category="Industrial",
             purchase_price=75.00, selling_price=139.99, quantity=19, warehouse_id=1,
             bin_location="D-04-B2", supplier="IndustrialPro Supply",
             reorder_threshold=8, min_stock=4, unit="pcs",
             tags="printer,label,thermal,barcode",
             description="203dpi, USB+Ethernet, 4\" width, 6ips"),
    ]

    item_objs = []
    for d in items_data:
        pp = d["purchase_price"]
        sp = d["selling_price"]
        margin = round((sp - pp) / pp * 100, 2)
        exp_date = d.pop("expiration_date", None)
        item = models.InventoryItem(
            **d,
            profit_margin=margin,
            expiration_date=exp_date,
            barcode=f"BC{d['sku'].replace('-', '')}",
            created_at=now - datetime.timedelta(days=random.randint(30, 365)),
            updated_at=now - datetime.timedelta(days=random.randint(1, 30)),
            is_active=True,
            last_movement=now - datetime.timedelta(days=random.randint(1, 15)),
        )
        db.add(item)
        item_objs.append(item)
    db.flush()

    # ── Invoices ──────────────────────────────────────────────────────────────
    invoices = [
        # Payable – paid
        models.Invoice(invoice_number="INV-PAY-001", invoice_type="payable",
                       counterparty="TechSource Electronics", amount=45800.00, paid_amount=45800.00,
                       status="paid", issue_date=now - datetime.timedelta(days=45),
                       due_date=now - datetime.timedelta(days=15),
                       payment_date=now - datetime.timedelta(days=18),
                       notes="Q1 electronics bulk order", created_at=now - datetime.timedelta(days=45),
                       updated_at=now - datetime.timedelta(days=18)),
        models.Invoice(invoice_number="INV-PAY-002", invoice_type="payable",
                       counterparty="Global Apparel Co", amount=28400.00, paid_amount=28400.00,
                       status="paid", issue_date=now - datetime.timedelta(days=60),
                       due_date=now - datetime.timedelta(days=30),
                       payment_date=now - datetime.timedelta(days=32),
                       notes="Spring clothing collection", created_at=now - datetime.timedelta(days=60),
                       updated_at=now - datetime.timedelta(days=32)),
        models.Invoice(invoice_number="INV-PAY-003", invoice_type="payable",
                       counterparty="FoodVault Inc", amount=12600.00, paid_amount=12600.00,
                       status="paid", issue_date=now - datetime.timedelta(days=30),
                       due_date=now - datetime.timedelta(days=5),
                       payment_date=now - datetime.timedelta(days=6),
                       notes="Monthly food & beverage restock",
                       created_at=now - datetime.timedelta(days=30),
                       updated_at=now - datetime.timedelta(days=6)),
        # Payable – unpaid upcoming
        models.Invoice(invoice_number="INV-PAY-004", invoice_type="payable",
                       counterparty="TechSource Electronics", amount=62000.00, paid_amount=0.0,
                       status="unpaid", issue_date=now - datetime.timedelta(days=10),
                       due_date=now + datetime.timedelta(days=20),
                       notes="Q2 electronics bulk order",
                       created_at=now - datetime.timedelta(days=10),
                       updated_at=now - datetime.timedelta(days=10)),
        models.Invoice(invoice_number="INV-PAY-005", invoice_type="payable",
                       counterparty="IndustrialPro Supply", amount=18500.00, paid_amount=0.0,
                       status="unpaid", issue_date=now - datetime.timedelta(days=5),
                       due_date=now + datetime.timedelta(days=25),
                       notes="Industrial equipment reorder",
                       created_at=now - datetime.timedelta(days=5),
                       updated_at=now - datetime.timedelta(days=5)),
        models.Invoice(invoice_number="INV-PAY-006", invoice_type="payable",
                       counterparty="MedSupply Corp", amount=8200.00, paid_amount=0.0,
                       status="pending", issue_date=now - datetime.timedelta(days=3),
                       due_date=now + datetime.timedelta(days=27),
                       notes="Medical supplies monthly order",
                       created_at=now - datetime.timedelta(days=3),
                       updated_at=now - datetime.timedelta(days=3)),
        # Payable – overdue
        models.Invoice(invoice_number="INV-PAY-007", invoice_type="payable",
                       counterparty="Global Apparel Co", amount=15700.00, paid_amount=0.0,
                       status="overdue", issue_date=now - datetime.timedelta(days=50),
                       due_date=now - datetime.timedelta(days=20),
                       notes="Winter collection - OVERDUE",
                       created_at=now - datetime.timedelta(days=50),
                       updated_at=now - datetime.timedelta(days=1)),
        models.Invoice(invoice_number="INV-PAY-008", invoice_type="payable",
                       counterparty="FoodVault Inc", amount=6800.00, paid_amount=0.0,
                       status="overdue", issue_date=now - datetime.timedelta(days=40),
                       due_date=now - datetime.timedelta(days=10),
                       notes="Perishables order - OVERDUE",
                       created_at=now - datetime.timedelta(days=40),
                       updated_at=now - datetime.timedelta(days=1)),
        # Payable – recurring
        models.Invoice(invoice_number="INV-PAY-009", invoice_type="payable",
                       counterparty="IndustrialPro Supply", amount=3500.00, paid_amount=0.0,
                       status="recurring", issue_date=now,
                       due_date=now + datetime.timedelta(days=30),
                       is_recurring=True, recurrence_interval="monthly",
                       notes="Monthly warehouse maintenance contract",
                       created_at=now, updated_at=now),
        models.Invoice(invoice_number="INV-PAY-010", invoice_type="payable",
                       counterparty="TechSource Electronics", amount=1200.00, paid_amount=0.0,
                       status="recurring", issue_date=now,
                       due_date=now + datetime.timedelta(days=7),
                       is_recurring=True, recurrence_interval="weekly",
                       notes="Weekly IT equipment subscription",
                       created_at=now, updated_at=now),

        # Receivable – paid
        models.Invoice(invoice_number="INV-REC-001", invoice_type="receivable",
                       counterparty="RetailChain Plus", amount=85000.00, paid_amount=85000.00,
                       status="paid", issue_date=now - datetime.timedelta(days=35),
                       due_date=now - datetime.timedelta(days=5),
                       payment_date=now - datetime.timedelta(days=7),
                       notes="Bulk electronics order Q1",
                       created_at=now - datetime.timedelta(days=35),
                       updated_at=now - datetime.timedelta(days=7)),
        models.Invoice(invoice_number="INV-REC-002", invoice_type="receivable",
                       counterparty="E-Commerce Hub", amount=32400.00, paid_amount=32400.00,
                       status="paid", issue_date=now - datetime.timedelta(days=25),
                       due_date=now - datetime.timedelta(days=3),
                       payment_date=now - datetime.timedelta(days=4),
                       notes="Monthly clothing consignment",
                       created_at=now - datetime.timedelta(days=25),
                       updated_at=now - datetime.timedelta(days=4)),
        models.Invoice(invoice_number="INV-REC-003", invoice_type="receivable",
                       counterparty="Direct Buyers Inc", amount=18750.00, paid_amount=18750.00,
                       status="paid", issue_date=now - datetime.timedelta(days=20),
                       due_date=now + datetime.timedelta(days=10),
                       payment_date=now - datetime.timedelta(days=2),
                       notes="Industrial equipment sale",
                       created_at=now - datetime.timedelta(days=20),
                       updated_at=now - datetime.timedelta(days=2)),
        # Receivable – unpaid upcoming
        models.Invoice(invoice_number="INV-REC-004", invoice_type="receivable",
                       counterparty="RetailChain Plus", amount=54000.00, paid_amount=0.0,
                       status="unpaid", issue_date=now - datetime.timedelta(days=8),
                       due_date=now + datetime.timedelta(days=22),
                       notes="Q2 electronics order",
                       created_at=now - datetime.timedelta(days=8),
                       updated_at=now - datetime.timedelta(days=8)),
        models.Invoice(invoice_number="INV-REC-005", invoice_type="receivable",
                       counterparty="B2B Partners LLC", amount=27600.00, paid_amount=0.0,
                       status="unpaid", issue_date=now - datetime.timedelta(days=12),
                       due_date=now + datetime.timedelta(days=18),
                       notes="Clothing and accessories bulk",
                       created_at=now - datetime.timedelta(days=12),
                       updated_at=now - datetime.timedelta(days=12)),
        models.Invoice(invoice_number="INV-REC-006", invoice_type="receivable",
                       counterparty="E-Commerce Hub", amount=9800.00, paid_amount=0.0,
                       status="pending", issue_date=now - datetime.timedelta(days=2),
                       due_date=now + datetime.timedelta(days=28),
                       notes="Medical supplies order",
                       created_at=now - datetime.timedelta(days=2),
                       updated_at=now - datetime.timedelta(days=2)),
        # Receivable – overdue
        models.Invoice(invoice_number="INV-REC-007", invoice_type="receivable",
                       counterparty="Direct Buyers Inc", amount=12300.00, paid_amount=0.0,
                       status="overdue", issue_date=now - datetime.timedelta(days=55),
                       due_date=now - datetime.timedelta(days=25),
                       notes="Food & Beverage order - OVERDUE",
                       created_at=now - datetime.timedelta(days=55),
                       updated_at=now - datetime.timedelta(days=1)),
        models.Invoice(invoice_number="INV-REC-008", invoice_type="receivable",
                       counterparty="B2B Partners LLC", amount=8500.00, paid_amount=0.0,
                       status="overdue", issue_date=now - datetime.timedelta(days=45),
                       due_date=now - datetime.timedelta(days=15),
                       notes="Office supplies bulk order - OVERDUE",
                       created_at=now - datetime.timedelta(days=45),
                       updated_at=now - datetime.timedelta(days=1)),
        # Receivable – recurring
        models.Invoice(invoice_number="INV-REC-009", invoice_type="receivable",
                       counterparty="RetailChain Plus", amount=15000.00, paid_amount=0.0,
                       status="recurring", issue_date=now,
                       due_date=now + datetime.timedelta(days=30),
                       is_recurring=True, recurrence_interval="monthly",
                       notes="Monthly SLA maintenance contract",
                       created_at=now, updated_at=now),
        models.Invoice(invoice_number="INV-REC-010", invoice_type="receivable",
                       counterparty="E-Commerce Hub", amount=4200.00, paid_amount=0.0,
                       status="recurring", issue_date=now,
                       due_date=now + datetime.timedelta(days=30),
                       is_recurring=True, recurrence_interval="monthly",
                       notes="Monthly fulfillment service fee",
                       created_at=now, updated_at=now),
        # Extra mixed invoices
        models.Invoice(invoice_number="INV-PAY-011", invoice_type="payable",
                       counterparty="MedSupply Corp", amount=4500.00, paid_amount=4500.00,
                       status="paid", issue_date=now - datetime.timedelta(days=70),
                       due_date=now - datetime.timedelta(days=40),
                       payment_date=now - datetime.timedelta(days=42),
                       notes="PPE bulk purchase", created_at=now - datetime.timedelta(days=70),
                       updated_at=now - datetime.timedelta(days=42)),
        models.Invoice(invoice_number="INV-REC-011", invoice_type="receivable",
                       counterparty="Direct Buyers Inc", amount=22000.00, paid_amount=0.0,
                       status="unpaid", issue_date=now - datetime.timedelta(days=6),
                       due_date=now + datetime.timedelta(days=24),
                       notes="Electronics accessories bulk",
                       created_at=now - datetime.timedelta(days=6),
                       updated_at=now - datetime.timedelta(days=6)),
        models.Invoice(invoice_number="INV-PAY-012", invoice_type="payable",
                       counterparty="Global Apparel Co", amount=9200.00, paid_amount=4600.00,
                       status="pending", issue_date=now - datetime.timedelta(days=15),
                       due_date=now + datetime.timedelta(days=15),
                       notes="Partial payment - summer collection",
                       created_at=now - datetime.timedelta(days=15),
                       updated_at=now - datetime.timedelta(days=5)),
        models.Invoice(invoice_number="INV-REC-012", invoice_type="receivable",
                       counterparty="B2B Partners LLC", amount=38000.00, paid_amount=19000.00,
                       status="pending", issue_date=now - datetime.timedelta(days=20),
                       due_date=now + datetime.timedelta(days=10),
                       notes="Partial payment received - industrial equipment",
                       created_at=now - datetime.timedelta(days=20),
                       updated_at=now - datetime.timedelta(days=3)),
        models.Invoice(invoice_number="INV-PAY-013", invoice_type="payable",
                       counterparty="IndustrialPro Supply", amount=75000.00, paid_amount=0.0,
                       status="overdue", issue_date=now - datetime.timedelta(days=65),
                       due_date=now - datetime.timedelta(days=35),
                       notes="Large industrial equipment purchase - OVERDUE",
                       created_at=now - datetime.timedelta(days=65),
                       updated_at=now - datetime.timedelta(days=1)),
    ]
    for inv in invoices:
        db.add(inv)
    db.flush()

    # ── Company Balance ───────────────────────────────────────────────────────
    db.add(models.CompanyBalance(
        id=1,
        balance=125000.00,
        currency="USD",
        last_updated=now,
    ))
    db.flush()

    # ── Stock Movements ───────────────────────────────────────────────────────
    all_item_ids = [item.id for item in item_objs]
    movements = []
    movement_types = ["in", "out", "adjustment", "transfer"]
    references = [
        "PO-2024-001", "PO-2024-002", "SO-2024-001", "SO-2024-002",
        "SO-2024-003", "ADJ-001", "TRF-001", "TRF-002",
        "INV-PAY-001", "INV-REC-001",
    ]
    performers = ["System", "John Smith", "Maria Garcia", "Tom Lee", "Sarah Johnson"]

    qty_map = {}

    # Seed initial stock levels (IN movements)
    for item_obj in item_objs:
        qty_before = 0.0
        qty_after = item_obj.quantity
        qty_map[item_obj.id] = item_obj.quantity
        created_at = now - datetime.timedelta(days=90)
        movements.append(models.StockMovement(
            item_id=item_obj.id,
            movement_type="in",
            quantity=item_obj.quantity,
            quantity_before=qty_before,
            quantity_after=qty_after,
            reference="INITIAL-STOCK",
            notes="Initial stock entry",
            warehouse_id=item_obj.warehouse_id,
            created_at=created_at,
            performed_by="System",
        ))

    # Generate 100+ realistic movements over last 90 days
    random.seed(42)
    for i in range(110):
        item_id = random.choice(all_item_ids)
        # Find current qty from map
        current_qty = qty_map.get(item_id, 50.0)
        m_type = random.choice(["in", "out", "out", "out", "adjustment"])
        if m_type == "in":
            qty = round(random.uniform(5, 80), 1)
        elif m_type == "out":
            qty = round(random.uniform(1, min(30, max(1, current_qty))), 1)
        else:
            qty = round(random.uniform(-10, 20), 1)

        qty_before = max(0.0, current_qty)
        if m_type == "in":
            qty_after = qty_before + qty
        elif m_type == "out":
            qty_after = max(0.0, qty_before - qty)
        else:
            qty_after = max(0.0, qty_before + qty)

        qty_map[item_id] = qty_after

        days_ago = random.randint(0, 89)
        created_at = now - datetime.timedelta(days=days_ago)

        movements.append(models.StockMovement(
            item_id=item_id,
            movement_type=m_type,
            quantity=abs(qty),
            quantity_before=qty_before,
            quantity_after=qty_after,
            reference=random.choice(references),
            notes=f"Movement #{i + 1}",
            warehouse_id=random.choice([1, 2, 3]),
            created_at=created_at,
            performed_by=random.choice(performers),
        ))

    for mv in movements:
        db.add(mv)
    db.flush()

    # ── Alerts ────────────────────────────────────────────────────────────────
    # Find low-stock items
    low_stock_skus = [
        ("ELC-HUB-004", "USB-C Hub 7-Port"),
        ("ELC-KEY-005", "Mechanical Keyboard TKL"),
        ("ELC-CAM-009", "Webcam 4K Ultra HD"),
        ("CLT-CAP-001", "Oakley Sports Cap"),
        ("FDB-TEA-001", "Green Tea Organic 500g"),
        ("FDB-VIT-001", "Vitamin C Supplements"),
        ("IND-ZTI-001", "Zip Ties Assorted 500pk"),
        ("OFF-MRK-001", "Whiteboard Markers Set"),
    ]
    for sku, name in low_stock_skus:
        item_obj = db.query(models.InventoryItem).filter(models.InventoryItem.sku == sku).first()
        if item_obj:
            db.add(models.Alert(
                alert_type="low_stock",
                severity="warning",
                title=f"Low Stock: {name}",
                message=f"{name} (SKU: {sku}) is below reorder threshold. Current qty: {item_obj.quantity}",
                item_id=item_obj.id,
                is_read=False,
                created_at=now - datetime.timedelta(hours=random.randint(1, 48)),
            ))

    # Overdue invoice alerts
    overdue_invoices = [
        ("INV-PAY-007", "Global Apparel Co", 15700.00, "payable"),
        ("INV-PAY-008", "FoodVault Inc", 6800.00, "payable"),
        ("INV-REC-007", "Direct Buyers Inc", 12300.00, "receivable"),
        ("INV-PAY-013", "IndustrialPro Supply", 75000.00, "payable"),
    ]
    for inv_num, party, amount, inv_type in overdue_invoices:
        severity = "critical" if amount > 20000 else "warning"
        db.add(models.Alert(
            alert_type="overdue_invoice",
            severity=severity,
            title=f"Overdue Invoice: {inv_num}",
            message=f"Invoice {inv_num} from {party} (${amount:,.2f}) is overdue. Type: {inv_type}",
            item_id=None,
            is_read=False,
            created_at=now - datetime.timedelta(hours=random.randint(1, 24)),
        ))

    # Expiry alerts
    expiry_alerts = [
        ("FDB-PRT-001", "Protein Bars Box 24pk", 90),
        ("FDB-ENG-001", "Energy Drinks Case 24", 120),
    ]
    for sku, name, days_left in expiry_alerts:
        item_obj = db.query(models.InventoryItem).filter(models.InventoryItem.sku == sku).first()
        if item_obj:
            db.add(models.Alert(
                alert_type="expiry",
                severity="warning",
                title=f"Expiry Warning: {name}",
                message=f"{name} (SKU: {sku}) expires in {days_left} days. Check inventory levels.",
                item_id=item_obj.id,
                is_read=False,
                created_at=now - datetime.timedelta(hours=random.randint(1, 12)),
            ))

    # System alert
    db.add(models.Alert(
        alert_type="system",
        severity="info",
        title="CyberWare System Initialized",
        message="Warehouse management system has been successfully initialized with seed data.",
        item_id=None,
        is_read=True,
        created_at=now - datetime.timedelta(hours=1),
    ))

    db.commit()
