using Microsoft.AspNetCore.Mvc;
using SmartStock.Entities;
using SmartStock.Requests;

namespace SmartStock.Controllers;

[ApiController]
[Route("api/[controller]")]
public class InventoryController : ControllerBase
{
    private readonly IInventoryService _inventoryService;

    public InventoryController(IInventoryService inventoryService)
    {
        _inventoryService = inventoryService;
    }

    [HttpPost("receive")]
    public async Task<IActionResult> ReceiveStock(
        ReceiveStockRequest request,
        CancellationToken cancellationToken = default)
    {
        return await ExecuteStockOperationAsync(() =>
            _inventoryService.ReceiveStockAsync(
                request.ProductId,
                request.WarehouseId,
                request.Quantity));
    }

    [HttpPost("issue")]
    public async Task<IActionResult> IssueStock(
        IssueStockRequest request,
        CancellationToken cancellationToken = default)
    {
        return await ExecuteStockOperationAsync(() =>
            _inventoryService.IssueStockAsync(
                request.ProductId,
                request.WarehouseId,
                request.Quantity));
    }

    [HttpPost("adjust")]
    public async Task<IActionResult> AdjustStock(
        AdjustStockRequest request)
    {
        return await ExecuteStockOperationAsync(() =>
            _inventoryService.AdjustStockAsync(
                request.ProductId,
                request.WarehouseId,
                request.Adjustment,
                request.Reason));
    }

    [HttpPost("transfer")]
    public async Task<IActionResult> TransferStock(
        TransferStockRequest request)
    {
        try
        {
            await _inventoryService.TransferStockAsync(
                request.ProductId,
                request.SourceWarehouseId,
                request.DestinationWarehouseId,
                request.Quantity,
                request.Reference);
            return Ok(new { message = "Stock transferred successfully." });
        }
        catch (Exception exception) when (
            exception is ArgumentOutOfRangeException ||
            exception is ArgumentException)
        {
            return BadRequest(new ProblemDetails { Title = "Invalid transfer", Detail = exception.Message });
        }
        catch (InventoryItemNotFoundException exception)
        {
            return NotFound(new ProblemDetails { Title = "Product or warehouse not found", Detail = exception.Message });
        }
        catch (InvalidOperationException exception)
        {
            return Conflict(new ProblemDetails { Title = "Transfer could not be completed", Detail = exception.Message });
        }
    }

    [HttpPost("reserve")]
    public async Task<IActionResult> ReserveStock(
        ReserveStockRequest request)
    {
        try
        {
            var reservation = await _inventoryService.ReserveStockAsync(
                request.ProductId,
                request.WarehouseId,
                request.Quantity,
                request.Reference,
                request.ExpiresAt);
            return StatusCode(StatusCodes.Status201Created, reservation);
        }
        catch (ArgumentOutOfRangeException exception)
        {
            return BadRequest(new ProblemDetails { Title = "Invalid reservation", Detail = exception.Message });
        }
        catch (InventoryItemNotFoundException exception)
        {
            return NotFound(new ProblemDetails { Title = "Product or warehouse not found", Detail = exception.Message });
        }
        catch (InvalidOperationException exception)
        {
            return Conflict(new ProblemDetails { Title = "Reservation could not be completed", Detail = exception.Message });
        }
    }

    [HttpPost("reservations/{reservationId:guid}/release")]
    public async Task<IActionResult> ReleaseReservation(Guid reservationId)
    {
        try
        {
            await _inventoryService.ReleaseReservationAsync(reservationId);
            return Ok(new { message = "Reservation released successfully." });
        }
        catch (InventoryItemNotFoundException exception)
        {
            return NotFound(new ProblemDetails { Title = "Reservation not found", Detail = exception.Message });
        }
        catch (InvalidOperationException exception)
        {
            return Conflict(new ProblemDetails { Title = "Reservation could not be released", Detail = exception.Message });
        }
    }

    private async Task<IActionResult> ExecuteStockOperationAsync(
        Func<Task<InventoryBalance>> operation)
    {
        try
        {
            return Ok(await operation());
        }
        catch (ArgumentOutOfRangeException exception)
        {
            return BadRequest(new ProblemDetails
            {
                Title = "Invalid stock quantity",
                Detail = exception.Message
            });
        }
        catch (InventoryItemNotFoundException exception)
        {
            return NotFound(new ProblemDetails
            {
                Title = "Product or warehouse not found",
                Detail = exception.Message
            });
        }
        catch (InvalidOperationException exception)
        {
            return Conflict(new ProblemDetails
            {
                Title = "Stock operation could not be completed",
                Detail = exception.Message
            });
        }
    }
}