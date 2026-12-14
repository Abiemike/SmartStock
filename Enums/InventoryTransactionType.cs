namespace SmartStock.Enums;

public enum InventoryTransactionType
{
    Receipt = 1,
    Issue = 2,
    Adjustment = 3,
    TransferIn = 4,
    TransferOut = 5,
    Reservation = 6,
    ReservationRelease = 7
}